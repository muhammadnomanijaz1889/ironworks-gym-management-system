<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/45ad5add-a6dd-4b0b-b254-c357ca838edc

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## MySQL database

The schema and sample records are in [`sql/gym_management.sql`](./sql/gym_management.sql). Run it first in MySQL Workbench or the MySQL command line using an account allowed to create databases. It creates `gym_management` and tables for members, trainers, plans, memberships, payments, attendance, and workout plans.

For the MySQL command line, run:

```sh
mysql -u your_mysql_user -p < sql/gym_management.sql
mysql -u your_mysql_user -p gym_management < sql/demo_operations.sql
```

Run [`sql/demo_operations.sql`](./sql/demo_operations.sql) in MySQL Workbench or with the second command above to demonstrate DDL, DML, DQL, constraints, operators, aggregates, joins, subqueries, views, and transactions. Destructive DDL and DML examples use temporary tables and leave the gym sample data unchanged. The optional role/grant examples near the end require MySQL 8.0+ and administrator privileges; replace the sample password before uncommenting them.

The current web app still stores its demo records in browser `localStorage`; it does not yet connect to this MySQL database.
