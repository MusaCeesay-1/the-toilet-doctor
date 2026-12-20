# The Toilet Doctor

Run npm ci under Node 24, then npm run dev. Run npm test, npm run build, npm run test:web and node tests/staff.mjs for local checks. Browser tests use Chrome and intercept booking submissions.

## Public site

GitHub Pages serves the main branch root. Run npm run build:pages after changing the React form to rebuild published/booking.js and published/booking.css. Publish the three HTML files, referenced images, styles, scripts and published bundles together. The standard Vite build outputs a separate dist copy for local preview.

## Managing bookings

Sign in at https://musaceesay-1.github.io/the-toilet-doctor/staff.html using the invited account. Confirm a visit only after agreeing a time with the customer. Browser notifications require an open dashboard, an active session and notification permission. Each scheduled time uses GMT.

For database administration, open https://supabase.com/dashboard/project/dbtrenqrcnbjsuauuxyj/editor and select public.booking_requests. Sort by created_at descending. The customer reference is the first eight characters of id. Check the customer's phone number and job details before confirming a match. Call the customer to agree a time, then set confirmed_at to the agreed visit timestamp and status to confirmed together. Other statuses are pending, cancelled and completed. The private booking_internal.outgoing view queues pending staff alerts and confirmed visits with a customer email. Email delivery depends on the scheduled Gmail task. Check the dashboard and contact customers directly for urgent visits. No automatic WhatsApp messages are sent.

The site uses only a publishable key. Visitors can insert a pending request and cannot read requests or change status. Keep administrative keys out of the web files. Online submissions save customer details. WhatsApp drafts alone do not create bookings.
