# MongoDB Atlas setup for Vedic Divine Astro

Vercel's filesystem is ephemeral. Configure MongoDB Atlas so prescriptions and admin configuration persist across deployments and serverless instances.

1. Create a free MongoDB Atlas cluster at https://www.mongodb.com/atlas.
2. Create a database user and password in **Database Access**.
3. Add network access for your Vercel deployment (for initial setup, `0.0.0.0/0` is the usual Atlas option for serverless deployments; use strong database credentials).
4. In **Database → Connect → Drivers**, copy the connection string.
5. In Vercel → Project → Settings → Environment Variables, add:

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=tathastu_prescriptions
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose-a-long-unique-password
ADMIN_SECRET=use-a-long-random-secret
```

URL-encode special characters in the MongoDB username/password. After saving variables, redeploy the project.

## Data layout

The application uses the `content` collection in the `tathastu_prescriptions` database. It stores prescription consultations and the admin-configured pad collections. Use a separate database from any other client.

## Security

Never commit `.env.local` or expose MongoDB credentials in browser code. Do not enable `MONGODB_TLS_INSECURE` in production. Set a unique strong admin password and random `ADMIN_SECRET` before sharing the URL with the client.


## Brand and deployment notes

The visible workspace and generated prescription labels use **Vedic Divine Astro**. The old Jyotishi label is no longer included in the built-in prescription label set. Existing MongoDB `padLabels` records are persistent and may override defaults; if the old wording remains after deployment, update/delete the corresponding `astrologer_name`, `lh_name`, or `plabel_astrologer` records in the admin label configuration.

Consultation saving requires a reachable MongoDB Atlas cluster. An `SSL alert number 80` / `TLS handshake failed` response is a server-side TLS handshake rejection, not a form validation failure. Verify the production `MONGODB_URI` in Vercel (Atlas **Connect → Drivers** URI, correct cluster hostname, URL-encoded password), confirm the cluster is running, and allow the Vercel deployment's outbound network in Atlas Network Access. Redeploy after changing environment variables. Do not disable TLS certificate verification in production.
