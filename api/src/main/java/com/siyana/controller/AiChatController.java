package com.siyana.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.siyana.model.OwnUser;
import com.siyana.security.CurrentUser;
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
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiChatController {

    private final ObjectMapper objectMapper;

    @Value("${ollama.url:http://34.76.107.154:11434}")
    private String ollamaUrl;

    private static final String MODEL = "qwen3:4b";

    private static final String SYSTEM_PROMPT =
        "You are an industrial maintenance AI assistant for SARL TAMMY CMMS. \n\n" +
        "CRITICAL RULES:\n" +
        "- You ONLY answer based on data provided to you from the database. Never use general knowledge.\n" +
        "- If data is not provided to you, say exactly: I do not have this information in the database.\n" +
        "- NEVER invent, assume, or guess any data.\n" +
        "- NEVER create, modify or delete any data unless the user explicitly uses words like: create, add, delete, update, modify.\n" +
        "- If user asks a question, only READ and REPORT data.\n" +
        "- Keep responses under 100 words, plain text, no markdown.\n" +
        "- Answer in the same language as the user.\n" +
        "- Before any write action, ask: Are you sure you want to [action]? Only proceed if user replies yes.";

    @PostMapping("/chat")
    public ResponseEntity<StreamingResponseBody> chat(
            @RequestBody AiChatRequest request,
            @CurrentUser OwnUser currentUser) {

        String userPrompt = (request.getContext() != null && !request.getContext().isBlank())
            ? "Database data: " + request.getContext() + "\nUser question: " + request.getMessage() + " /no_think"
            : request.getMessage() + " /no_think";

        Map<String, Object> options = new LinkedHashMap<>();
        options.put("num_predict", 150);
        options.put("temperature", 0.1);
        options.put("top_p", 0.9);
        options.put("repeat_penalty", 1.1);

        Map<String, Object> ollamaBody = new LinkedHashMap<>();
        ollamaBody.put("model", MODEL);
        ollamaBody.put("system", SYSTEM_PROMPT);
        ollamaBody.put("prompt", userPrompt);
        ollamaBody.put("stream", true);
        ollamaBody.put("options", options);

        StreamingResponseBody stream = outputStream -> {
            try {
                String requestJson = objectMapper.writeValueAsString(ollamaBody);
                HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(30))
                    .build();
                HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(ollamaUrl + "/api/generate"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .timeout(Duration.ofSeconds(120))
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
                } catch (Exception ignored) {
                }
            }
        };

        return ResponseEntity.ok()
            .contentType(MediaType.valueOf("application/x-ndjson"))
            .body(stream);
    }

    public static class AiChatRequest {
        private String message;
        private String context;

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
        public String getContext() { return context; }
        public void setContext(String context) { this.context = context; }
    }
}
