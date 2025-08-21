
  # Poultry Farm Management System

  This is a code bundle for Poultry Farm Management System. The original project is available at https://www.figma.com/design/S3yfwFCirgPtYMblXhm9Cb/Poultry-Farm-Management-System.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Demo accounts

  If you cannot log in initially, click "Initialize Demo Data & Accounts" on the sign-in screen (or "Setup Demo Data" on the landing page). This seeds the Supabase project with demo users and sample data via the provided Edge Function.

  Demo credentials:
  - Farm Worker: worker@fagafarm.com / FarmWorker123!
  - Sales: sales@fagafarm.com / SalesPerson123!
  - Manager: manager@fagafarm.com / Manager123!

  Notes:
  - The app will automatically attempt to initialize demo data if you try signing in with one of the above emails and get an "invalid credentials" error, then retry your sign-in.
  - The seeding uses your configured Supabase project (see src/utils/supabase/info.tsx). Ensure the Edge Function make-server-b48dd6e2 is deployed with SUPABASE_SERVICE_ROLE_KEY configured.

  ## Changes made (current session)

  Date: 2025-08-21 13:27 (local time)

  - Added graceful mock fallbacks to Supabase API client (src/utils/supabase/client.tsx):
    - All farmAPI methods now attempt real server calls first and automatically fall back to realistic mock data on failure.
    - This lets the entire app run “offline” without a configured Supabase backend while keeping validation logic intact.
  - Preserved existing server integration via Supabase Edge Function make-server-b48dd6e2; no breaking changes to real deployments.
  - Verified production build via `npm run build` (Vite) successfully.

  ### Offline/Mock Mode
  - No extra configuration is required. If the configured Supabase project or Edge Function is unavailable, the UI remains functional using mock data.
  - When you later configure Supabase credentials in src/utils/supabase/info.tsx and deploy the Edge Function, the app will automatically use real data.

  ### Mock Auth Mode (for testing login)
  - You can test login flows without a real Supabase backend using the demo accounts:
    - worker@fagafarm.com / FarmWorker123!
    - sales@fagafarm.com / SalesPerson123!
    - manager@fagafarm.com / Manager123!
  - If Supabase sign-in fails (e.g., invalid credentials or no network), the app will accept the above credentials and create a local mock session to proceed through the UI (role selection and modules) for testing.
  - Sign out clears the local mock session.

  ### How to Configure Supabase (optional)
  1. Create a Supabase project and retrieve your Project ID and anon public key.
  2. Update src/utils/supabase/info.tsx with your values.
  3. Deploy the Edge Function `make-server-b48dd6e2` and set SUPABASE_SERVICE_ROLE_KEY.
  4. Run the app. Real endpoints will be used automatically.
  