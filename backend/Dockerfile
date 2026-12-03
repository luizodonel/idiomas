# ==============================================================================
# EuroPass Idiomas - Backend Dockerfile (Multi-Stage Spring Boot 3 / Java 17)
# Otimizado para baixo consumo de RAM em VPS Hostinger (4GB - 8GB)
# ==============================================================================

FROM maven:3.9-eclipse-temurin-17-alpine AS builder
WORKDIR /workspace

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN apk add --no-cache tzdata curl \
    && addgroup -S europass \
    && adduser -S europass -G europass

COPY --from=builder /workspace/target/*.jar /app/app.jar
RUN chown -R europass:europass /app

USER europass:europass

ENV TZ=UTC
ENV PORT=8080
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError -Duser.timezone=UTC -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD curl -fsS http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
