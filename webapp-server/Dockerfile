FROM python:3.11-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

# Set work directory
WORKDIR /app

# Install system dependencies
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-client \
        build-essential \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Copy project
COPY ./server /app/

# Create volumes for static and media files
RUN mkdir -p /vol/web/static
RUN mkdir -p /vol/web/media

# Create user to run the app
RUN adduser --disabled-password --no-create-home --gecos "" django-user

# Make django-user owner of the vol directory
RUN chown -R django-user:django-user /vol/
RUN chmod -R 755 /vol/web

USER django-user

# Expose port
EXPOSE 8000

# Run the application
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "webapp_server.wsgi:application"]
