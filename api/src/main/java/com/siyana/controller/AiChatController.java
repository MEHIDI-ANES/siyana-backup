package com.siyana.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.siyana.model.OwnUser;
import com.siyana.security.CurrentUser;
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
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiChatController {

    private final ObjectMapper objectMapper;
    private final AssetService assetService;
    private final WorkOrderService workOrderService;
    private final PartService partService;
    private final LocationService locationService;
    private final RequestService requestService;
    private final InterventionReportService interventionReportService;
    private final UserService userService;

    @Value("${ollama.url:http://host.docker.internal:11434}")
    private String ollamaUrl;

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

        Long companyId = currentUser.getCompany().getId();
        String message = request.getMessage() != null ? request.getMessage().toLowerCase() : "";
        String context;
        try {
            context = CompletableFuture
                .supplyAsync(() -> fetchContext(message, companyId))
                .get(120, TimeUnit.SECONDS);
        } catch (Exception e) {
            context = "";
        }

        String userContent = (context.isEmpty()
            ? request.getMessage()
            : "Database context:\n" + context + "\n\nQuestion: " + request.getMessage()) + " /no_think";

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

        try {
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

            HttpResponse<String> response = client.send(
                httpRequest, HttpResponse.BodyHandlers.ofString());

            JsonNode root = objectMapper.readTree(response.body());
            String content = root.path("message").path("content").asText("");

            Map<String, String> result = new LinkedHashMap<>();
            result.put("content", content);
            return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(objectMapper.writeValueAsString(result));

        } catch (Exception e) {
            try {
                Map<String, String> err = new LinkedHashMap<>();
                err.put("error", e.getMessage() != null ? e.getMessage() : "Unknown error");
                return ResponseEntity.internalServerError()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(objectMapper.writeValueAsString(err));
            } catch (Exception ignored) {
                return ResponseEntity.internalServerError().body("{\"error\":\"Internal error\"}");
            }
        }
    }

    private String fetchContext(String message, Long companyId) {
        StringBuilder ctx = new StringBuilder();
        try {
            // --- ALWAYS include: assets, locations, recent work orders ---

            // All locations
            List<com.siyana.model.Location> allLocations = new ArrayList<>(locationService.findByCompany(companyId));
            StringBuilder locBlock = new StringBuilder();
            for (com.siyana.model.Location l : allLocations) {
                locBlock.append("- ID: ").append(l.getId())
                        .append(" | Name: ").append(l.getName());
                if (l.getAddress() != null) locBlock.append(" | Code: ").append(l.getAddress());
                locBlock.append("\n");
            }
            if (locBlock.length() > 0) ctx.append("ALL LOCATIONS:\n").append(locBlock).append("\n");

            // Detect if message mentions a specific location
            com.siyana.model.Location mentionedLocation = null;
            for (com.siyana.model.Location l : allLocations) {
                if (l.getName() != null && message.contains(l.getName().toLowerCase())) {
                    mentionedLocation = l;
                    break;
                }
            }

            // All assets: filter to mentioned location if one was detected, otherwise send all compactly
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

            // Assets not operational (quick reference)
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

            // Recent work orders (last 30 days)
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

            // Today's work orders (highlighted separately for downtime queries)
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

            // --- KEYWORD-BASED additional context ---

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
