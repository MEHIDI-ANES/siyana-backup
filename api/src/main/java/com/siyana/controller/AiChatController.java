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
        "Answer ONLY based on database data provided below.\n" +
        "Never invent or assume data.\n" +
        "If the database shows no work orders today, say 'No machines reported down today based on the data.' " +
        "Never say you don't have information if data was provided.\n" +
        "Be concise - max 3 sentences unless user asks for details.\n" +
        "Answer in the same language as the user.\n" +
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
                .get(30, TimeUnit.SECONDS);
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
        options.put("num_predict", 200);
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
                .connectTimeout(Duration.ofSeconds(90))
                .build();
            HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(ollamaUrl + "/api/chat"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .timeout(Duration.ofSeconds(90))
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
            boolean wantsAssets = contains(message, "asset", "machine", "equipment", "actif", "équipement", "appareil", "device");
            boolean wantsWorkOrders = contains(message, "work order", "workorder", "ot ", " ot", "intervention", "maintenance", "order", "ordre", "task", "tâche", "repair", "réparation");
            boolean wantsLocations = contains(message, "location", "zone", "site", "area", "lieu", "endroit", "place", "where");
            boolean wantsReports = contains(message, "intervention report", "rapport", "report", "compte rendu");
            boolean wantsRequests = contains(message, "request", "demande", "ticket", "complaint", "réclamation");
            boolean wantsParts = contains(message, "part", "stock", "inventory", "piece", "spare", "pièce", "inventaire", "quantit");
            boolean wantsUsers = contains(message, "worker", "technician", "technicien", "team", "user", "personnel", "équipe", "staff", "employee", "employé");
            boolean wantsHistory = contains(message, "history", "historique", "past", "previous", "last", "dernier");
            boolean wantsDowntime = contains(message, "today", "aujourd'hui", "down", "panne", "broke", "broken",
                    "failed", "failure", "stopped", "arrêt", "which machine", "quelle machine", "tomber en panne",
                    "not working", "out of service", "hors service");

            // Downtime queries need focused context — suppress generic asset list so it doesn't bury the key data
            if (wantsDowntime) wantsAssets = false;

            // For general/overview questions that match no specific keyword, fetch everything
            boolean noneMatched = !wantsAssets && !wantsWorkOrders && !wantsLocations
                    && !wantsReports && !wantsRequests && !wantsParts && !wantsUsers && !wantsHistory && !wantsDowntime;
            if (noneMatched) {
                wantsAssets = true;
                wantsWorkOrders = true;
                wantsParts = true;
                wantsRequests = true;
                wantsUsers = true;
            }

            if (wantsLocations) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.Location l : locationService.findByCompany(companyId)) {
                    if (count++ >= 30) break;
                    block.append("- ").append(l.getName());
                    if (l.getAddress() != null) block.append(" (").append(l.getAddress()).append(")");
                    block.append("\n");
                }
                if (block.length() > 0) ctx.append("LOCATIONS:\n").append(block).append("\n");
            }

            if (wantsAssets) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.Asset a : assetService.findByCompany(companyId)) {
                    if (count++ >= 30) break;
                    block.append("- ").append(a.getName());
                    if (a.getLocation() != null) block.append(" | Location: ").append(a.getLocation().getName());
                    if (a.getDescription() != null) block.append(" | ").append(a.getDescription());
                    block.append("\n");
                }
                if (block.length() > 0) ctx.append("ASSETS:\n").append(block).append("\n");
            }

            if (wantsWorkOrders || wantsHistory) {
                int count = 0;
                StringBuilder block = new StringBuilder();
                for (com.siyana.model.WorkOrder w : workOrderService.findByCompany(companyId)) {
                    if (count++ >= 30) break;
                    block.append("- [").append(w.getStatus()).append("] ").append(w.getTitle());
                    if (w.getAsset() != null) block.append(" | Asset: ").append(w.getAsset().getName());
                    if (w.getLocation() != null) block.append(" | Location: ").append(w.getLocation().getName());
                    block.append("\n");
                }
                if (block.length() > 0) ctx.append("WORK ORDERS:\n").append(block).append("\n");
            }

            if (wantsDowntime) {
                LocalDate today = LocalDate.now();
                Date startOfDay = Date.from(today.atStartOfDay(ZoneId.systemDefault()).toInstant());
                Date startOfTomorrow = Date.from(today.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant());

                StringBuilder block = new StringBuilder();
                for (com.siyana.model.WorkOrder w : workOrderService.findByCompanyAndCreatedAtBetween(companyId, startOfDay, startOfTomorrow)) {
                    block.append("- WO#").append(w.getId())
                         .append(" Title: ").append(w.getTitle())
                         .append(" Status: ").append(w.getStatus())
                         .append(" Asset: ").append(w.getAsset() != null ? w.getAsset().getName() : "No asset")
                         .append(" Location: ").append(w.getAsset() != null && w.getAsset().getLocation() != null
                                 ? w.getAsset().getLocation().getName() : "N/A")
                         .append(" Priority: ").append(w.getPriority())
                         .append(" Created: ").append(w.getCreatedAt())
                         .append("\n");
                }
                ctx.append("WORK ORDERS CREATED TODAY (").append(today).append("):\n");
                ctx.append(block.length() > 0 ? block : "- No work orders created today\n");
                ctx.append("\n");

                StringBuilder downBlock = new StringBuilder();
                for (com.siyana.model.Asset a : assetService.findByCompany(companyId)) {
                    if (a.getStatus() != null && a.getStatus().isReallyDown()) {
                        downBlock.append("- Asset: ").append(a.getName())
                                 .append(" ID: ").append(a.getId())
                                 .append(" Status: ").append(a.getStatus())
                                 .append(" Location: ").append(a.getLocation() != null ? a.getLocation().getName() : "N/A")
                                 .append("\n");
                    }
                }
                ctx.append("ASSETS NOT OPERATIONAL:\n");
                ctx.append(downBlock.length() > 0 ? downBlock : "- All assets are operational\n");
                ctx.append("\n");
            }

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
