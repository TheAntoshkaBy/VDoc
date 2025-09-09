# ==== 1) Сборка фронта (CRA) ====
FROM node:20-alpine AS fe
WORKDIR /fe
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --legacy-peer-deps
COPY frontend ./
RUN npm run build

# ==== 2) Сборка бэка + встраивание статики ====
FROM maven:3.9-eclipse-temurin-21 AS be
WORKDIR /be
COPY pom.xml .
RUN mvn -q -DskipTests dependency:go-offline
COPY backend/src ./src
RUN rm -rf src/main/resources/static && mkdir -p src/main/resources/static
COPY --from=fe /fe/build ./src/main/resources/static
RUN mvn -q -DskipTests package

# ==== 3) Рантайм ====
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=be /be/target/*.jar /app/app.jar
EXPOSE 8080
ENV JAVA_OPTS=""
CMD ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
