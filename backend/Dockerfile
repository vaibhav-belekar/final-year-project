# Dockerfile for Backend API
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better caching
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY api.py .
COPY logo_mapper.py .

# Copy parent directory files needed by the backend
COPY ../main.py ../main.py
COPY ../agents/ ../agents/
COPY ../data/ ../data/
COPY ../models/ ../models/
COPY ../utils/ ../utils/

# Expose port
EXPOSE 8000

# Run the application
CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]

