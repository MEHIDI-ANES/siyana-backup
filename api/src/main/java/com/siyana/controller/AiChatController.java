package com.siyana.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.siyana.model.OwnUser;
import com.siyana.security.CurrentUser;
import com.siyana.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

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
        "If data not available say: I don't have this information.\n" +
        "Be concise - max 3 sentences unless user asks for details.\n" +
        "Answer in the same language as the user.\n" +
        "Never create/modify/delete data unless user explicitly asks.";

    @PostMapping("/chat")
    public ResponseEntity<StreamingResponseBody> chat(
            @RequestBody AiChatRequest request,
            @CurrentUser OwnUser currentUser) {

        Long companyId = currentUser.getCompany().getId();
        String message = request.getMessage() != null ? request.getMessage().toLowerCase() : "";
        String context = fetchContext(message, companyId);

        String userContent = context.isEmpty()
            ? request.getMessage() + " /no_think"
            : "Database context:\n" + context + "\n\nQuestion: " + request.getMessage() + " /no_think";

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
        options.put("num_predict", 150);
        options.put("temperature", 0.1);
        options.put("num_ctx", 2048);

        Map<String, Object> ollamaBody = new LinkedHashMap<>();
        ollamaBody.put("model", request.getModel() != null ? request.getModel() : "qwen3:1.7b");
        ollamaBody.put("messages", messages);
        ollamaBody.put("stream", true);
        ollamaBody.put("options", options);

        StreamingResponseBody stream = outputStream -> {
            try {
                String requestJson = objectMapper.writeValueAsString(ollamaBody);
                HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofMillis(120000))
                    .build();
                HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(ollamaUrl + "/api/chat"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .timeout(Duration.ofMillis(120000))
                    .build();

                HttpResponse<InputStream> response = client.send(
                    httpRequest, HttpResponse.BodyHandlers.ofInputStream());

                try (InputStream is = response.body()) {
                    byte[] buffer = new byte[4096];
                    int bytesRead;
                    while ((bytesRead = is.read(buffer)) != -1) {
                        outputStream.write(buffer, 0, bytesRead);
                        outputStream.flush();
                    }
                }
            } catch (Exception e) {
                try {
                    String error = "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}";
                    outputStream.write(error.getBytes());
                } catch (Exception ignored) {}
            }
        };

        return ResponseEntity.ok()
            .contentType(MediaType.valueOf("application/x-ndjson"))
            .body(stream);
    }

    private String fetchContext(String message, Long companyId) {
        StringBuilder ctx = new StringBuilder();
        try {
            boolean wantsAssets = contains(message, "asset", "machine", "equipment", "actif");
            boolean wantsWorkOrders = contains(message, "work order", "workorder", "ot ", " ot", "intervention", "maintenance");
            boolean wantsLocations = contains(message, "location", "zone", "site", "area");
            boolean wantsReports = contains(message, "intervention report", "rapport", "report");
            boolean wantsRequests = contains(message, "request", "demande", "ticket");
            boolean wantsParts = contains(message, "part", "stock", "inventory", "piece", "spare");
            boolean wantsUsers = contains(message, "worker", "technician", "technicien", "team", "user", "personnel");
            boolean wantsHistory = contains(message, "history", "historique", "past", "previous");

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
