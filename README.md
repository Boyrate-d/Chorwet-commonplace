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

The app uses SQLite and stores uploaded community media in `backend/uploads` by default. For deployment, configure `SECRET_KEY`, `DATABASE_PATH`, `UPLOADS_DIR`, and `COOKIE_SECURE` in the hosting provider's environment settings.

## Deploy on KataBump

KataBump's [Python app hosting](https://katabump.com/en/python-hosting) supports Python apps and APIs, with repository upload, a configurable start command, and environment variables.

1. Create a Python app in KataBump and connect this repository.
2. Set the working directory to `backend`.
3. Set the install/build command to `pip install -r requirements.txt`.
4. Set the start command to `gunicorn app:app --bind 0.0.0.0:$PORT`. If KataBump specifies a different web port, use the port it provides.
5. Add these environment variables in the KataBump dashboard:
   - `SECRET_KEY`: a unique, long random value.
   - `COOKIE_SECURE`: `true` when the app is served over HTTPS.
   - `DATABASE_PATH`: a path on persistent storage for the SQLite database.
   - `UPLOADS_DIR`: a path on persistent storage for uploaded media.
6. Configure the app's public HTTP/HTTPS address and check `https://<your-app-domain>/api/health`.

Use test data until you have confirmed that KataBump preserves both the database and uploaded files across restarts and redeploys, and that backups can be restored. The app allows uploads up to 500 MB, so check the plan's storage limits before accepting uploads.

## Before public launch

1. Confirm durable storage for the SQLite database and uploads, schedule backups, and test restoring both together.
2. `privacy.html` and `terms.html` list `nevillekimutai51@gmail.com` as the public administrator contact.
3. Add `chorwetcommonplace.com` in KataBump, configure DNS, enable HTTPS, and verify redirects.
4. Keep the unique `SECRET_KEY` only in the hosting provider's environment settings; never commit it.
5. Keep `COOKIE_SECURE=true` on HTTPS so session cookies are sent only over HTTPS.
6. Verify registration, login, posting, uploads, profile, gathering, follow, logout, and privacy/terms flows on the public domain.

The `render.yaml` and `render.staging.yaml` files are retained as Render-specific deployment configurations; KataBump does not use them.
