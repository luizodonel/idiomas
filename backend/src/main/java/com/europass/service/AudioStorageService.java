package com.europass.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.net.URI;
import java.time.Instant;
import java.util.UUID;

/**
 * Persistencia de gravacoes de audio em storage S3-compatible (Cloudflare R2 ou MinIO)
 * para evitar consumo de disco local na VPS da Hostinger.
 */
@Slf4j
@Service
public class AudioStorageService {

    @Value("${europass.storage.s3.enabled:false}")
    private boolean s3Enabled;

    @Value("${europass.storage.s3.endpoint:}")
    private String endpoint;

    @Value("${europass.storage.s3.region:auto}")
    private String region;

    @Value("${europass.storage.s3.bucket:europass-audio}")
    private String bucket;

    @Value("${europass.storage.s3.access-key:}")
    private String accessKey;

    @Value("${europass.storage.s3.secret-key:}")
    private String secretKey;

    @Value("${europass.storage.s3.public-url:}")
    private String publicUrl;

    public String storeAudio(UUID studentId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return null;
        }
        if (!s3Enabled || endpoint.isBlank() || accessKey.isBlank() || secretKey.isBlank()) {
            log.debug("Storage S3 desativado ou sem credenciais; audio processado apenas em memoria.");
            return null;
        }

        String ext = resolveExtension(file.getContentType());
        String key = String.format("recordings/%s/%d-%s.%s",
                studentId, Instant.now().toEpochMilli(), UUID.randomUUID().toString().substring(0, 8), ext);

        try (S3Client client = S3Client.builder()
                .endpointOverride(URI.create(endpoint))
                .region(Region.of(region.isBlank() ? "us-east-1" : region))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(accessKey, secretKey)))
                .serviceConfiguration(S3Configuration.builder()
                        .pathStyleAccessEnabled(true)
                        .build())
                .build()) {

            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .contentType(file.getContentType() != null ? file.getContentType() : "audio/webm")
                    .build();

            client.putObject(request, RequestBody.fromBytes(file.getBytes()));

            if (!publicUrl.isBlank()) {
                String base = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
                return base + "/" + key;
            }
            return String.format("%s/%s/%s", endpoint, bucket, key);
        } catch (Exception ex) {
            log.warn("Falha ao enviar gravacao para storage S3-compatible: {}", ex.getMessage());
            return null;
        }
    }

    private String resolveExtension(String contentType) {
        if (contentType == null) return "webm";
        if (contentType.contains("wav")) return "wav";
        if (contentType.contains("ogg")) return "ogg";
        if (contentType.contains("mpeg") || contentType.contains("mp3")) return "mp3";
        return "webm";
    }
}
