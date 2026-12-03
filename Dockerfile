# ==============================================================================
# EuroPass Idiomas - Dockerfile Unificado (Coolify / Single-Container VPS)
# Etapa 1: Build Frontend Angular -> Etapa 2: Build Spring Boot 3 -> Etapa 3: JRE 17 Alpine
# ==============================================================================

FROM node:22-alpine AS build-frontend
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-17-alpine AS build-backend
WORKDIR /app/backend

COPY backend/pom.xml ./
RUN mvn dependency:go-offline -B

COPY backend/src ./src
COPY --from=build-frontend /app/frontend/dist/europass-frontend/browser/ ./src/main/resources/static/

RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN apk add --no-cache tzdata curl \
    && addgroup -S europass \
    && adduser -S europass -G europass

COPY --from=build-backend /app/backend/target/*.jar /app/app.jar
RUN chown -R europass:europass /app

USER europass:europass

ENV TZ=UTC
ENV PORT=8080
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+UseG1GC -Duser.timezone=UTC -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
