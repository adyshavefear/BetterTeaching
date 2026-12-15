FROM node:24-bookworm-slim AS web
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
COPY web/reader.js /web/reader.js
COPY web/excel.mjs web/tools.mjs /web/
COPY test_reader.js /test_reader.js
RUN node --test roster.test.mjs /test_reader.js
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /api
COPY backend/pom.xml ./
COPY backend/src/ src/
COPY --from=web /frontend/dist/ src/main/resources/static/
COPY infra/oracle/maven-mirror.xml /tmp/mirror.xml
RUN mvn -B -ntp -s /tmp/mirror.xml clean verify || mvn -B -ntp -U clean verify

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /api/target/*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
