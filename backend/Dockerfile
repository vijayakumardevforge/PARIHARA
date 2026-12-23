# Stage 1: Build Spring Boot JAR with Java 21 + Maven
FROM maven:3.9.9-eclipse-temurin-21 AS builder
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

# Stage 2: Minimal Java 21 runtime image
FROM eclipse-temurin:21-jre
WORKDIR /app

COPY --from=builder /app/target/parihara-backend-0.1.0-SNAPSHOT.jar app.jar

EXPOSE 8085
ENTRYPOINT ["sh", "-c", "exec java -XX:+UseSerialGC -XX:MaxRAMPercentage=70.0 -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/urandom -Dserver.port=${PORT:-8085} -jar app.jar"]
