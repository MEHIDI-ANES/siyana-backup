package com.siyana.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.siyana.model.Asset;
import com.siyana.model.OwnUser;
import com.siyana.model.Part;
import com.siyana.model.PartQuantity;
import com.siyana.model.WorkOrder;
import com.siyana.model.enums.MaintenanceType;
import com.siyana.model.enums.Priority;
import com.siyana.model.enums.Status;
import com.siyana.security.CurrentUser;
import com.siyana.model.IotDevice;
import com.siyana.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiChatController {

    private final ObjectMapper objectMapper;
    private final AssetService assetService;
    private final WorkOrderService workOrderService;
    private final PartService partService;
    private final PartQuantityService partQuantityService;
    private final LocationService locationService;
    private final RequestService requestService;
    private final InterventionReportService interventionReportService;
    private final UserService userService;
    private final IotService iotService;

    @Value("${ollama.url:http://host.docker.internal:11434}")
    private String ollamaUrl;

    private final Map<Long, PendingWorkOrderData> pendingWOCache = new ConcurrentHashMap<>();

    private static final String SYSTEM_PROMPT =
        "You are the AI maintenance assistant for SARL TAMMY CMMS (Siyana).\n" +
        "Answer ONLY based on the database data provided below. Never invent or assume data.\n" +
        "When asked about assets in a zone or location, filter the ALL ASSETS list by the Location field and list them.\n" +
        "When asked which machine is down, check ASSETS NOT OPERATIONAL and RECENT WORK ORDERS.\n" +
        "If the database shows no work orders today, say 'No machines reported down today based on the data.'\n" +
        "Never say you don't have information if data was provided.\n" +
        "Be concise - list items clearly. Answer in the same language as the user.\n" +
        "Never create/modify/delete data unless user explicitly asks.";

    @PostMapping("/chat")
    public ResponseEntity<String> chat(
            @RequestBody AiChatRequest request,
            @CurrentUser OwnUser currentUser) {

        Long userId = currentUser.getId();
        Long companyId = currentUser.getCompany().getId();
        String message = request.getMessage() != null ? request.getMessage() : "";
        String msgLower = message.toLowerCase().trim();

        try {
            // --- Confirm pending WO ---
            if (isYes(msgLower) && pendingWOCache.containsKey(userId)) {
                PendingWorkOrderData pending = pendingWOCache.get(userId);
                String customId = createWorkOrderFromPending(pending, currentUser);
                pendingWOCache.remove(userId);

                Map<String, Object> result = new LinkedHashMap<>();
                result.put("content", "✅ Work Order " + customId + " created successfully! You can view it in the Work Orders section.");
                result.put("workOrderCreated", customId);
                return ok(result);
            }

            // --- Cancel pending WO ---
            if (isNo(msgLower) && pendingWOCache.containsKey(userId)) {
                pendingWOCache.remove(userId);
                Map<String, Object> result = new LinkedHashMap<>();
                result.put("content", "Work order cancelled.");
                return ok(result);
            }

            // --- IoT command intent (stop/start motor) ---
            if (isIotCommandIntent(msgLower)) {
                List<IotDevice> allDevices = iotService.getDevicesByCompany(companyId);
                if (allDevices.isEmpty()) {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("content", "No IoT devices found for your company. Register a device first via the Live System page.");
                    return ok(result);
                }

                boolean isStopping = contains(msgLower,
                    "stop", "arrêter", "arreter", "couper", "éteindre", "eteindre", "halt", "désactiver");
                String command = isStopping ? "STOP" : "START";
                String emoji = isStopping ? "🔴" : "🟢";
                String action = isStopping ? "Stopping" : "Starting";

                // Match devices mentioned in the message, fall back to all
                List<IotDevice> targets = new ArrayList<>();
                for (IotDevice d : allDevices) {
                    String dName = (d.getMachineName() != null ? d.getMachineName() : d.getName()).toLowerCase();
                    if (msgLower.contains(dName) || msgLower.contains(d.getDeviceId().toLowerCase())) {
                        targets.add(d);
                    }
                }
                if (targets.isEmpty()) targets = allDevices;

                StringBuilder sb = new StringBuilder();
                sb.append(emoji).append(" ").append(action).append(" motor");
                if (targets.size() == 1) {
                    String name = targets.get(0).getMachineName() != null
                        ? targets.get(0).getMachineName() : targets.get(0).getName();
                    sb.append(" for **").append(name).append("**");
                }
                sb.append("...\n\n");

                for (IotDevice d : targets) {
                    String name = d.getMachineName() != null ? d.getMachineName() : d.getName();
                    try {
                        iotService.sendCommand(d.getId(), command, companyId);
                        sb.append("✅ ").append(command).append(" command sent to **").append(name).append("**\n");
                    } catch (Exception e) {
                        sb.append("❌ Failed to send command to **").append(name).append("**\n");
                    }
                }
                sb.append("\nCheck the **Live System** page to confirm the status change.");

                Map<String, Object> result = new LinkedHashMap<>();
                result.put("content", sb.toString());
                result.put("iotAction", command);
                return ok(result);
            }

            // --- Detect create intent ---
            if (isCreateWorkOrderIntent(msgLower)) {
                String modelId = request.getModel() != null ? request.getModel() : "qwen3:1.7b";
                List<OwnUser> companyUsers = new ArrayList<>(userService.findByCompany(companyId));
                PendingWorkOrderData woData = extractWOData(message, modelId, companyUsers);

                // Resolve assigned technician
                OwnUser assignedUser = null;
                if (woData.getAssignedTo() != null && !woData.getAssignedTo().isBlank()) {
                    String assignedName = woData.getAssignedTo().toLowerCase().trim();
                    assignedUser = companyUsers.stream()
                        .filter(u -> {
                            String full = (u.getFirstName() + " " + u.getLastName()).toLowerCase();
                            String rev = (u.getLastName() + " " + u.getFirstName()).toLowerCase();
                            return full.contains(assignedName) || rev.contains(assignedName)
                                || u.getFirstName().toLowerCase().contains(assignedName)
                                || u.getLastName().toLowerCase().contains(assignedName);
                        })
                        .findFirst().orElse(null);
                }
                if (assignedUser != null) {
                    woData.setMatchedUserId(assignedUser.getId());
                    woData.setResolvedAssignedName(assignedUser.getFirstName() + " " + assignedUser.getLastName());
                } else {
                    woData.setResolvedAssignedName(currentUser.getFirstName() + " " + currentUser.getLastName());
                }

                // Try to match asset in DB
                List<Asset> companyAssets = new ArrayList<>(assetService.findByCompany(companyId));
                if (woData.getAssetName() != null && !woData.getAssetName().isBlank()) {
                    String nameLower = woData.getAssetName().toLowerCase();
                    Asset found = companyAssets.stream()
                        .filter(a -> a.getName() != null && a.getName().toLowerCase().contains(nameLower))
                        .findFirst().orElse(null);
                    if (found == null) {
                        // Try reverse: asset name contains the extracted name
                        found = companyAssets.stream()
                            .filter(a -> a.getName() != null && nameLower.contains(a.getName().toLowerCase()))
                            .findFirst().orElse(null);
                    }
                    if (found != null) {
                        woData.setMatchedAssetId(found.getId());
                        woData.setAssetName(found.getName());
                        woData.setAssetIdCode(found.getId() != null ? found.getId().toString() : null);
                    }
                }

                pendingWOCache.put(userId, woData);

                Map<String, Object> result = new LinkedHashMap<>();
                result.put("content", buildConfirmationMessage(woData, currentUser));
                result.put("pendingWorkOrder", woData);
                result.put("requiresConfirmation", true);
                return ok(result);
            }

            // --- Normal chat flow ---
            String context;
            try {
                context = CompletableFuture
                    .supplyAsync(() -> fetchContext(msgLower, companyId))
                    .get(120, TimeUnit.SECONDS);
            } catch (Exception e) {
                context = "";
            }

            String userContent = (context.isEmpty()
                ? message
                : "Database context:\n" + context + "\n\nQuestion: " + message) + " /no_think";

            List<Map<String, String>> messages = new ArrayList<>();
            Map<String, String> systemMsg = new LinkedHashMap<>();
            systemMsg.put("role", "system");
            systemMsg.put("content", SYSTEM_PROMPT);
            messages.add(systemMsg);

            if (request.getConversationHistory() != null) {
                for (HistoryMessage h : request.getConversationHistory()) {
                    Map<String, String> histMsg = new LinkedHashMap<>();
                    histMsg.put("role", h.getRole() != null ? h.getRole() : "user");
                    histMsg.put("content", h.getContent() != null ? h.getContent() : "");
                    messages.add(histMsg);
                }
            }
            Map<String, String> userMsg = new LinkedHashMap<>();
            userMsg.put("role", "user");
            userMsg.put("content", userContent);
            messages.add(userMsg);

            Map<String, Object> options = new LinkedHashMap<>();
            options.put("num_predict", 500);
            options.put("temperature", 0.1);
            options.put("num_ctx", 4096);

            Map<String, Object> ollamaBody = new LinkedHashMap<>();
            ollamaBody.put("model", request.getModel() != null ? request.getModel() : "qwen3:1.7b");
            ollamaBody.put("messages", messages);
            ollamaBody.put("stream", false);
            ollamaBody.put("options", options);

            String requestJson = objectMapper.writeValueAsString(ollamaBody);
            HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(180))
                .build();
            HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(ollamaUrl + "/api/chat"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .timeout(Duration.ofSeconds(180))
                .build();

            HttpResponse<String> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body());
            String content = root.path("message").path("content").asText("");

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("content", content);
            return ok(result);

        } catch (Exception e) {
            try {
                Map<String, Object> err = new LinkedHashMap<>();
                err.put("error", e.getMessage() != null ? e.getMessage() : "Unknown error");
                return ResponseEntity.internalServerError()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(objectMapper.writeValueAsString(err));
            } catch (Exception ignored) {
                return ResponseEntity.internalServerError().body("{\"error\":\"Internal error\"}");
            }
        }
    }

    private ResponseEntity<String> ok(Map<String, Object> data) throws Exception {
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_JSON)
            .body(objectMapper.writeValueAsString(data));
    }

    private boolean isYes(String msg) {
        return msg.equals("yes") || msg.equals("oui") || msg.equals("confirm") || msg.equals("confirmer") || msg.equals("ok");
    }

    private boolean isNo(String msg) {
        return msg.equals("no") || msg.equals("non") || msg.equals("cancel") || msg.equals("annuler");
    }

    private boolean isIotCommandIntent(String msgLower) {
        boolean hasStop = contains(msgLower,
            "stop", "arrêter", "arreter", "couper", "éteindre", "eteindre", "halt", "désactiver", "desactiver");
        boolean hasStart = contains(msgLower,
            "start", "démarrer", "demarrer", "lancer", "allumer", "enable", "activer");
        boolean hasMachine = contains(msgLower,
            "motor", "moteur", "machine", "corazza", "esp32", "device");
        return (hasStop || hasStart) && hasMachine;
    }

    private boolean isCreateWorkOrderIntent(String msgLower) {
        boolean hasCreateVerb = contains(msgLower,
            "create", "créer", "creer", "make", "add", "ajouter",
            "open a ticket", "ouvrir un ticket", "open ticket",
            "créer un ot", "creer un ot", "nouvel ot", "nouveau bt",
            "nouvelle intervention", "nouvelle demande", "new work order");
        boolean hasWOKeyword = contains(msgLower,
            "work order", "workorder", " wo", "wo ",
            "ordre de travail", "bon de travail", " ot", "ot ",
            "ticket maintenance", "intervention");
        return hasCreateVerb && hasWOKeyword;
    }

    private PendingWorkOrderData extractWOData(String userMessage, String modelId, List<OwnUser> users) {
        StringBuilder techList = new StringBuilder();
        for (OwnUser u : users) {
            if (u.isEnabled()) {
                techList.append("- ").append(u.getFirstName()).append(" ").append(u.getLastName())
                        .append(" | Role: ").append(u.getRole() != null ? u.getRole().getName() : "").append("\n");
            }
        }

        String extractionPrompt =
            "Extract work order details from this message. " +
            "Return ONLY a JSON object with no extra text, no markdown, no explanation:\n" +
            "{\"assetName\":\"name or null\",\"title\":\"short title\",\"description\":\"detailed description\"," +
            "\"priority\":\"HIGH or MEDIUM or LOW or NONE\",\"maintenanceType\":\"CORRECTIVE or PREVENTIVE\"," +
            "\"assignedTo\":\"full name of technician if mentioned, or null\"," +
            "\"partsNeeded\":[{\"partName\":\"name\",\"partCode\":\"code or null\",\"quantity\":1}]}\n" +
            "IMPORTANT: If user mentions a person name like 'assign to X' or 'assigned to X' or 'technicien X', extract that exact name in assignedTo field.\n" +
            (techList.length() > 0 ? "AVAILABLE TECHNICIANS:\n" + techList + "\n" : "") +
            "Message: " + userMessage;

        try {
            List<Map<String, String>> messages = new ArrayList<>();
            Map<String, String> userMsg = new LinkedHashMap<>();
            userMsg.put("role", "user");
            userMsg.put("content", extractionPrompt + " /no_think");
            messages.add(userMsg);

            Map<String, Object> options = new LinkedHashMap<>();
            options.put("num_predict", 250);
            options.put("temperature", 0.0);

            Map<String, Object> ollamaBody = new LinkedHashMap<>();
            ollamaBody.put("model", modelId);
            ollamaBody.put("messages", messages);
            ollamaBody.put("stream", false);
            ollamaBody.put("options", options);

            String requestJson = objectMapper.writeValueAsString(ollamaBody);
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(60)).build();
            HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(ollamaUrl + "/api/chat"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .timeout(Duration.ofSeconds(60))
                .build();

            HttpResponse<String> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body());
            String content = root.path("message").path("content").asText("");

            // Extract JSON block from response
            String json = extractJsonBlock(content);
            if (json != null) {
                JsonNode node = objectMapper.readTree(json);
                PendingWorkOrderData data = new PendingWorkOrderData();
                data.setAssetName(nullOrString(node, "assetName"));
                data.setTitle(nullOrString(node, "title"));
                data.setDescription(nullOrString(node, "description"));
                data.setPriority(nullOrString(node, "priority"));
                data.setMaintenanceType(nullOrString(node, "maintenanceType"));
                data.setAssignedTo(nullOrString(node, "assignedTo"));

                List<PendingPartData> parts = new ArrayList<>();
                JsonNode partsNode = node.path("partsNeeded");
                if (partsNode.isArray()) {
                    for (JsonNode p : partsNode) {
                        PendingPartData part = new PendingPartData();
                        part.setPartName(nullOrString(p, "partName"));
                        part.setPartCode(nullOrString(p, "partCode"));
                        part.setQuantity(p.path("quantity").asInt(1));
                        if (part.getPartName() != null) parts.add(part);
                    }
                }
                data.setPartsNeeded(parts);
                return data;
            }
        } catch (Exception ignored) {
        }

        // Fallback: build minimal WO data from message
        PendingWorkOrderData fallback = new PendingWorkOrderData();
        fallback.setTitle("Maintenance work order");
        fallback.setDescription(userMessage);
        fallback.setPriority("NONE");
        fallback.setMaintenanceType("CORRECTIVE");
        fallback.setPartsNeeded(new ArrayList<>());
        return fallback;
    }

    private String extractJsonBlock(String text) {
        if (text == null) return null;
        Pattern p = Pattern.compile("\\{[\\s\\S]*\\}", Pattern.MULTILINE);
        Matcher m = p.matcher(text);
        if (m.find()) return m.group();
        return null;
    }

    private String nullOrString(JsonNode node, String field) {
        JsonNode v = node.path(field);
        if (v.isNull() || v.isMissingNode() || v.asText("").equalsIgnoreCase("null")) return null;
        return v.asText(null);
    }

    private String createWorkOrderFromPending(PendingWorkOrderData pending, OwnUser currentUser) {
        Long companyId = currentUser.getCompany().getId();

        // Resolve assigned technician
        OwnUser assignedUser = currentUser;
        if (pending.getMatchedUserId() != null) {
            try {
                OwnUser found = userService.findById(pending.getMatchedUserId()).orElse(null);
                if (found != null) assignedUser = found;
            } catch (Exception ignored) {
            }
        }

        WorkOrder wo = new WorkOrder();
        wo.setTitle(pending.getTitle() != null ? pending.getTitle() : "Work Order");
        wo.setDescription(pending.getDescription());
        wo.setStatus(Status.OPEN);
        wo.setPrimaryUser(assignedUser);

        // Set priority
        if (pending.getPriority() != null) {
            try {
                wo.setPriority(Priority.valueOf(pending.getPriority().toUpperCase()));
            } catch (IllegalArgumentException e) {
                wo.setPriority(Priority.NONE);
            }
        }

        // Set maintenance type
        if (pending.getMaintenanceType() != null) {
            try {
                String mt = pending.getMaintenanceType().toUpperCase();
                if (mt.equals("CORRECTIVE")) wo.setMaintenanceType(MaintenanceType.CORRECTIVE);
                else if (mt.startsWith("PREVENTIVE")) wo.setMaintenanceType(MaintenanceType.PREVENTIVE_SYSTEMATIC);
            } catch (Exception ignored) {
            }
        }

        // Set asset
        if (pending.getMatchedAssetId() != null) {
            try {
                assetService.findById(pending.getMatchedAssetId()).ifPresent(a -> {
                    wo.setAsset(a);
                    if (a.getLocation() != null) wo.setLocation(a.getLocation());
                });
            } catch (Exception ignored) {
            }
        }

        WorkOrder saved = workOrderService.create(wo, currentUser.getCompany());

        // Add parts
        if (pending.getPartsNeeded() != null && !pending.getPartsNeeded().isEmpty()) {
            List<Part> companyParts = new ArrayList<>(partService.findByCompany(companyId));
            for (PendingPartData partData : pending.getPartsNeeded()) {
                Part foundPart = findPartByNameOrCode(companyParts, partData.getPartName(), partData.getPartCode());
                if (foundPart != null) {
                    try {
                        PartQuantity pq = new PartQuantity();
                        pq.setPart(foundPart);
                        pq.setQuantity(partData.getQuantity());
                        pq.setWorkOrder(saved);
                        partQuantityService.create(pq);
                    } catch (Exception ignored) {
                    }
                }
            }
        }

        return saved.getCustomId() != null ? saved.getCustomId() : saved.getId().toString();
    }

    private Part findPartByNameOrCode(List<Part> parts, String name, String code) {
        for (Part p : parts) {
            if (code != null && !code.isBlank() && p.getBarcode() != null
                    && p.getBarcode().equalsIgnoreCase(code)) {
                return p;
            }
        }
        if (name != null && !name.isBlank()) {
            String nameLower = name.toLowerCase();
            for (Part p : parts) {
                if (p.getName() != null && p.getName().toLowerCase().contains(nameLower)) return p;
            }
            for (Part p : parts) {
                if (p.getName() != null && nameLower.contains(p.getName().toLowerCase())) return p;
            }
        }
        return null;
    }

    private String buildConfirmationMessage(PendingWorkOrderData wo, OwnUser user) {
        StringBuilder sb = new StringBuilder();
        sb.append("I will create this work order. Please confirm:\n\n");
        sb.append("**📋 Work Order Summary:**\n");
        if (wo.getAssetName() != null) sb.append("• **Asset:** ").append(wo.getAssetName()).append("\n");
        sb.append("• **Title:** ").append(wo.getTitle() != null ? wo.getTitle() : "—").append("\n");
        if (wo.getDescription() != null) sb.append("• **Description:** ").append(wo.getDescription()).append("\n");
        sb.append("• **Priority:** ").append(priorityDisplay(wo.getPriority())).append("\n");
        sb.append("• **Type:** ").append(wo.getMaintenanceType() != null ? wo.getMaintenanceType() : "CORRECTIVE").append("\n");
        String displayName = wo.getResolvedAssignedName() != null
            ? wo.getResolvedAssignedName()
            : user.getFirstName() + " " + user.getLastName();
        sb.append("• **Assigned to:** ").append(displayName).append("\n");
        if (wo.getPartsNeeded() != null && !wo.getPartsNeeded().isEmpty()) {
            sb.append("• **Parts needed:**\n");
            for (PendingPartData p : wo.getPartsNeeded()) {
                sb.append("  - ").append(p.getPartName());
                if (p.getPartCode() != null) sb.append(" (").append(p.getPartCode()).append(")");
                sb.append(" x").append(p.getQuantity()).append("\n");
            }
        }
        sb.append("\nType **YES** to confirm or **NO** to cancel.");
        return sb.toString();
    }

    private String priorityDisplay(String priority) {
        if (priority == null) return "NONE";
        return switch (priority.toUpperCase()) {
            case "HIGH" -> "🔴 HIGH";
            case "MEDIUM" -> "🟡 MEDIUM";
            case "LOW" -> "🟢 LOW";
            default -> "NONE";
        };
    }

    private String fetchContext(String message, Long companyId) {
        StringBuilder ctx = new StringBuilder();
        try {
            List<com.siyana.model.Location> allLocations = new ArrayList<>(locationService.findByCompany(companyId));
            StringBuilder locBlock = new StringBuilder();
            for (com.siyana.model.Location l : allLocations) {
                locBlock.append("- ID: ").append(l.getId())
                        .append(" | Name: ").append(l.getName());
                if (l.getAddress() != null) locBlock.append(" | Code: ").append(l.getAddress());
                locBlock.append("\n");
            }
            if (locBlock.length() > 0) ctx.append("ALL LOCATIONS:\n").append(locBlock).append("\n");

            com.siyana.model.Location mentionedLocation = null;
            for (com.siyana.model.Location l : allLocations) {
                if (l.getName() != null && message.contains(l.getName().toLowerCase())) {
                    mentionedLocation = l;
                    break;
                }
            }

            List<com.siyana.model.Asset> allAssets = new ArrayList<>(assetService.findByCompany(companyId));
            StringBuilder assetBlock = new StringBuilder();
            if (mentionedLocation != null) {
                final Long locId = mentionedLocation.getId();
                ctx.append("ASSETS IN ").append(mentionedLocation.getName()).append(":\n");
                for (com.siyana.model.Asset a : allAssets) {
                    if (a.getLocation() != null && a.getLocation().getId().equals(locId)) {
                        assetBlock.append("- ").append(a.getName())
                                  .append(" [").append(a.getId()).append("]")
                                  .append(" Status:").append(a.getStatus())
                                  .append(" Model:").append(a.getModel() != null ? a.getModel() : "N/A")
                                  .append("\n");
                    }
                }
            } else {
                ctx.append("ALL ASSETS IN DATABASE:\n");
                for (com.siyana.model.Asset a : allAssets) {
                    assetBlock.append("- ").append(a.getName())
                              .append(" [").append(a.getId()).append("]")
                              .append(" Status:").append(a.getStatus())
                              .append(" Loc:").append(a.getLocation() != null ? a.getLocation().getName() : "N/A")
                              .append("\n");
                }
            }
            ctx.append(assetBlock).append("\n");

            StringBuilder downBlock = new StringBuilder();
            for (com.siyana.model.Asset a : allAssets) {
                if (a.getStatus() != null && a.getStatus().isReallyDown()) {
                    downBlock.append("- Asset: ").append(a.getName())
                             .append(" | Status: ").append(a.getStatus())
                             .append(" | Location: ").append(a.getLocation() != null ? a.getLocation().getName() : "N/A")
                             .append("\n");
                }
            }
            ctx.append("ASSETS NOT OPERATIONAL:\n");
            ctx.append(downBlock.length() > 0 ? downBlock : "- All assets are operational\n");
            ctx.append("\n");

            LocalDate today = LocalDate.now();
            Date thirtyDaysAgo = Date.from(today.minusDays(30).atStartOfDay(ZoneId.systemDefault()).toInstant());
            Date tomorrow = Date.from(today.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant());
            StringBuilder woBlock = new StringBuilder();
            for (com.siyana.model.WorkOrder w : workOrderService.findByCompanyAndCreatedAtBetween(companyId, thirtyDaysAgo, tomorrow)) {
                woBlock.append("- ID: ").append(w.getId())
                       .append(" | Title: ").append(w.getTitle())
                       .append(" | Status: ").append(w.getStatus())
                       .append(" | Asset: ").append(w.getAsset() != null ? w.getAsset().getName() : "No asset")
                       .append(" | Location: ").append(w.getAsset() != null && w.getAsset().getLocation() != null
                               ? w.getAsset().getLocation().getName() : "N/A")
                       .append(" | Priority: ").append(w.getPriority())
                       .append(" | Created: ").append(w.getCreatedAt())
                       .append("\n");
            }
            ctx.append("RECENT WORK ORDERS (last 30 days):\n");
            ctx.append(woBlock.length() > 0 ? woBlock : "- No work orders in the last 30 days\n");
            ctx.append("\n");

            Date startOfDay = Date.from(today.atStartOfDay(ZoneId.systemDefault()).toInstant());
            StringBuilder todayBlock = new StringBuilder();
            for (com.siyana.model.WorkOrder w : workOrderService.findByCompanyAndCreatedAtBetween(companyId, startOfDay, tomorrow)) {
                todayBlock.append("- WO#").append(w.getId())
                          .append(" Title: ").append(w.getTitle())
                          .append(" Status: ").append(w.getStatus())
                          .append(" Asset: ").append(w.getAsset() != null ? w.getAsset().getName() : "No asset")
                          .append(" Location: ").append(w.getAsset() != null && w.getAsset().getLocation() != null
                                  ? w.getAsset().getLocation().getName() : "N/A")
                          .append(" Priority: ").append(w.getPriority())
                          .append("\n");
            }
            ctx.append("WORK ORDERS CREATED TODAY (").append(today).append("):\n");
            ctx.append(todayBlock.length() > 0 ? todayBlock : "- No work orders created today\n");
            ctx.append("\n");

            boolean wantsIot = contains(message,
                "temperature", "°c", "rpm", "iot", "live system", "live machine",
                "motor", "moteur", "corazza", "esp32", "capteur", "sensor",
                "machine status", "device status", "running", "stopped");
            if (wantsIot) {
                List<IotDevice> iotDevices = iotService.getDevicesByCompany(companyId);
                ctx.append("IOT LIVE MACHINE STATUS:\n");
                if (iotDevices.isEmpty()) {
                    ctx.append("- No IoT devices registered.\n");
                } else {
                    for (IotDevice d : iotDevices) {
                        String name = d.getMachineName() != null ? d.getMachineName() : d.getName();
                        ctx.append("- Machine: ").append(name)
                           .append(" | Device ID: ").append(d.getDeviceId())
                           .append(" | Status: ").append(d.getStatus())
                           .append(" | Temperature: ").append(
                               d.getLastTemperature() != null ? String.format("%.1f°C", d.getLastTemperature()) : "N/A")
                           .append(" | RPM: ").append(
                               d.getLastRpm() != null ? String.format("%.0f", d.getLastRpm()) : "N/A")
                           .append(" | Last Update: ").append(
                               d.getLastUpdate() != null ? d.getLastUpdate().toString() : "Never")
                           .append("\n");
                    }
                }
                ctx.append("\n");
            }

            boolean wantsParts = contains(message, "part", "stock", "inventory", "piece", "spare", "pièce", "inventaire", "quantit");
            boolean wantsRequests = contains(message, "request", "demande", "ticket", "complaint", "réclamation");
            boolean wantsReports = contains(message, "intervention report", "rapport", "report", "compte rendu");
            boolean wantsUsers = contains(message, "worker", "technician", "technicien", "team", "user", "personnel", "équipe", "staff", "employee", "employé");

            if (wantsParts) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.Part p : partService.findByCompany(companyId)) {
                    if (count++ >= 30) break;
                    block.append("- ").append(p.getName())
                         .append(" | Qty: ").append(p.getQuantity())
                         .append(" | Min: ").append(p.getMinQuantity()).append("\n");
                }
                if (block.length() > 0) ctx.append("PARTS/INVENTORY:\n").append(block).append("\n");
            }

            if (wantsRequests) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.Request r : requestService.findByCompany(companyId)) {
                    if (count++ >= 20) break;
                    block.append("- ").append(r.getTitle());
                    if (r.getLocation() != null) block.append(" | Location: ").append(r.getLocation().getName());
                    block.append("\n");
                }
                if (block.length() > 0) ctx.append("REQUESTS:\n").append(block).append("\n");
            }

            if (wantsReports) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.InterventionReport ir : interventionReportService.findByCompany(companyId)) {
                    if (count++ >= 20) break;
                    String desc = ir.getDescriptionPanne() != null ? ir.getDescriptionPanne() : ir.getCustomId();
                    block.append("- ").append(desc);
                    if (ir.getWorkOrder() != null) block.append(" | WO: ").append(ir.getWorkOrder().getTitle());
                    block.append(" [").append(ir.getStatus()).append("]\n");
                }
                if (block.length() > 0) ctx.append("INTERVENTION REPORTS:\n").append(block).append("\n");
            }

            if (wantsUsers) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.OwnUser u : userService.findByCompany(companyId)) {
                    if (!u.isEnabled()) continue;
                    if (count++ >= 20) break;
                    block.append("- ").append(u.getFirstName()).append(" ").append(u.getLastName())
                         .append(" (").append(u.getRole().getName()).append(")\n");
                }
                if (block.length() > 0) ctx.append("PERSONNEL:\n").append(block).append("\n");
            }

        } catch (Exception e) {
            // Return whatever was built before the error
        }
        return ctx.toString().trim();
    }

    private boolean contains(String text, String... keywords) {
        for (String kw : keywords) {
            if (text.contains(kw)) return true;
        }
        return false;
    }

    // ─── Inner classes ───────────────────────────────────────

    public static class PendingWorkOrderData {
        private String assetName;
        private String assetIdCode;
        private Long matchedAssetId;
        private String title;
        private String description;
        private String priority;
        private String maintenanceType;
        private String assignedTo;
        private Long matchedUserId;
        private String resolvedAssignedName;
        private List<PendingPartData> partsNeeded = new ArrayList<>();

        public String getAssetName() { return assetName; }
        public void setAssetName(String v) { this.assetName = v; }
        public String getAssetIdCode() { return assetIdCode; }
        public void setAssetIdCode(String v) { this.assetIdCode = v; }
        public Long getMatchedAssetId() { return matchedAssetId; }
        public void setMatchedAssetId(Long v) { this.matchedAssetId = v; }
        public String getTitle() { return title; }
        public void setTitle(String v) { this.title = v; }
        public String getDescription() { return description; }
        public void setDescription(String v) { this.description = v; }
        public String getPriority() { return priority; }
        public void setPriority(String v) { this.priority = v; }
        public String getMaintenanceType() { return maintenanceType; }
        public void setMaintenanceType(String v) { this.maintenanceType = v; }
        public String getAssignedTo() { return assignedTo; }
        public void setAssignedTo(String v) { this.assignedTo = v; }
        public Long getMatchedUserId() { return matchedUserId; }
        public void setMatchedUserId(Long v) { this.matchedUserId = v; }
        public String getResolvedAssignedName() { return resolvedAssignedName; }
        public void setResolvedAssignedName(String v) { this.resolvedAssignedName = v; }
        public List<PendingPartData> getPartsNeeded() { return partsNeeded; }
        public void setPartsNeeded(List<PendingPartData> v) { this.partsNeeded = v; }
    }

    public static class PendingPartData {
        private String partName;
        private String partCode;
        private int quantity = 1;

        public String getPartName() { return partName; }
        public void setPartName(String v) { this.partName = v; }
        public String getPartCode() { return partCode; }
        public void setPartCode(String v) { this.partCode = v; }
        public int getQuantity() { return quantity; }
        public void setQuantity(int v) { this.quantity = v; }
    }

    public static class AiChatRequest {
        private String message;
        private String model;
        private String context;
        private List<HistoryMessage> conversationHistory;

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
        public String getModel() { return model; }
        public void setModel(String model) { this.model = model; }
        public String getContext() { return context; }
        public void setContext(String context) { this.context = context; }
        public List<HistoryMessage> getConversationHistory() { return conversationHistory; }
        public void setConversationHistory(List<HistoryMessage> conversationHistory) { this.conversationHistory = conversationHistory; }
    }

    public static class HistoryMessage {
        private String role;
        private String content;

        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }
        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
    }
}
