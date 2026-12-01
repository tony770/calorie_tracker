# Production image. Railway detects this root Dockerfile and builds it on every push to main.
# Tests are skipped here: Railway's "Wait for CI" only deploys commits whose CI run passed.

FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY backend backend
COPY frontend frontend
# Also downloads a pinned Node, builds the Angular app and bundles it into the jar.
RUN cd backend && ./mvnw -B package -DskipTests

FROM eclipse-temurin:21-jre
RUN useradd --system --no-create-home app
USER app
WORKDIR /app
COPY --from=build /src/backend/target/calorie-tracker.jar app.jar
# Capped heap keeps memory (and Railway cost) predictable; Serial GC has the least overhead
# for a small single-instance app. Override from Railway variables without rebuilding.
ENV JAVA_TOOL_OPTIONS="-Xmx320m -XX:+UseSerialGC"
EXPOSE 8080
# The prod profile is always included, whatever SPRING_PROFILES_ACTIVE says: database and Google
# settings must come from environment variables, and the test login can never be switched on.
ENTRYPOINT ["java", "-Dspring.profiles.include=prod", "-jar", "app.jar"]
