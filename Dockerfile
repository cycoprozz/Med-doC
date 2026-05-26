FROM python:3.12-alpine
LABEL org.opencontainers.image.title="med-doc"
LABEL org.opencontainers.image.description="business-app project from Joffre AI OS workspace"
LABEL org.opencontainers.image.authors="Joffre Elpre <techstylebyjoffre@gmail.com>"
LABEL org.opencontainers.image.source="local:/Users/user/Med doC"
LABEL com.joffre.project.category="business-app"
LABEL com.joffre.project.labels="medical-billing,business-tools,javascript,netlify,joffre-ai-os"
WORKDIR /app
COPY . .
EXPOSE 5173
CMD ["python3", "-m", "http.server", "5173", "--bind", "0.0.0.0"]
