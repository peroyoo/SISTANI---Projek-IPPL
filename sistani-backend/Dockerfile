FROM python:3.10-slim

RUN apt-get update && apt-get install -y --no-install-recommends libxcb1 libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --timeout 600 --retries 10 -r requirements.txt

COPY requirements-cnn.txt .
RUN pip install --timeout 600 --retries 10 --index-url https://download.pytorch.org/whl/cpu -r requirements-cnn.txt

COPY requirements-cnn-extra.txt .
RUN pip install --timeout 600 --retries 10 -r requirements-cnn-extra.txt

COPY app ./app
COPY ml ./ml
COPY models_ai ./models_ai
COPY models_pretrained/multicrop ./models_pretrained/multicrop

RUN mkdir -p uploads

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]