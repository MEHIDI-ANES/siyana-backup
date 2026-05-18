FROM python:3.11-slim

WORKDIR /app

RUN pip install --no-cache-dir psycopg2-binary requests schedule

COPY data_sync.py .

CMD ["python", "-u", "data_sync.py"]
