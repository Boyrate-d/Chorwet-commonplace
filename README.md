# Chorwet Common Place

A community space for Chorwet to connect, share stories, discover gatherings, and celebrate local culture.

## Run locally

From the `backend` directory, install the dependencies and start the Flask app:

```powershell
python -m pip install -r requirements.txt
$env:SECRET_KEY = "use-a-long-random-value"
python app.py
```

Then visit `http://127.0.0.1:5000`.

The app uses SQLite and stores uploaded community media in `backend/uploads` by default. For deployment, configure `SECRET_KEY`, `DATABASE_PATH`, `UPLOADS_DIR`, and `COOKIE_SECURE` as shown in `render.yaml`.

## Staging preview

In Render, create a Blueprint from this repository and set its Blueprint file path to `render.staging.yaml`. This creates a separate free web service with its own generated session secret. Free services use an ephemeral filesystem, so staging accounts, posts, and uploads can be erased when the service sleeps, restarts, or redeploys. Use test data only; production needs persistent storage.
