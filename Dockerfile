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
COPY pom.xml ./pom.xml
COPY backend/pom.xml ./backend/pom.xml
RUN mvn -q -DskipTests -f backend/pom.xml dependency:go-offline
COPY backend/src ./backend/src
RUN rm -rf backend/src/main/resources/static && mkdir -p backend/src/main/resources/static
COPY --from=fe /fe/build ./backend/src/main/resources/static
RUN mvn -q -DskipTests -f backend/pom.xml package

# ==== 3) Рантайм ====
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=be /be/backend/target/*.jar /app/app.jar
EXPOSE 8080
ENV JAVA_OPTS=""
CMD ["java","-jar","/app/app.jar"]