FROM python:3.12-slim

WORKDIR /datasets

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY datasets/requirements.txt /datasets/requirements.txt
RUN pip install --no-cache-dir -r /datasets/requirements.txt

COPY datasets/ /datasets/
RUN chmod +x /datasets/entrypoint.sh

ENV DATASET_SCALE=dev \
    DATASET_OUT=/data \
    PYTHONUNBUFFERED=1

VOLUME ["/data"]

ENTRYPOINT ["/datasets/entrypoint.sh"]
