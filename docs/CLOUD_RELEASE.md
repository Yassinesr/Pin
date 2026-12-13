# Pīn cloud release · December 13, 2026

The repository contains a release path. A live release requires an authorized AWS session and an isolated preview. Nothing in this document certifies a deployment.

## Runtime

Amplify Gen 3 hosts the site, identity and PostgreSQL progress RPCs. The production browser bundle contains the publishable key and optional coach URL. Private media and the developer workspace are excluded. Audio analysis runs on the device. The online coach receives confirmed text and recent turns only after opt-in. A Lambda authorizer checks the signature against the selected backend's /auth/jwks endpoint, issuer, audience, time and subject. Use an audience dedicated to the app's access tokens. Verify the actual preview token and claims before promotion. Never configure the audience from an untrusted request.

The regional Bedrock model must support Converse with system prompts. Only the configured foundation model and usage table are in the coach's data permissions. API throttling, reserved concurrency and the 60-request daily subject limit constrain load. These are not spending caps. Configure AWS budget notifications and an existing monitored SNS alarm topic. API 5xx errors trigger an alarm at three in five minutes. Function logs have 14-day retention. Check Bedrock invocation logging, region, model terms and data policies before enabling learner traffic.

## Release

Use a clean branch checkout and short-lived AWS credentials with the intended account. Use current AWS CLI with amplifygen3, SAM CLI, Docker, Node 24 and Python. Keep tokens in the runner's secret store. Never commit a session or provide it in a chat.

1. Set AWS_REGION, PIN_AWS_ACCOUNT and PIN_APP. Confirm the environment name, existing app and billing in the console. The AWS CLI may provision an app and roles if the named app does not exist.
2. For an empty preview only, run `python scripts/release-cloud.py preview bootstrap`. Amplify supplies its environment-specific backend variables during the source build. The bootstrap does not enable online coaching.
3. Set PIN_SITE_ORIGIN, AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, PIN_ISSUER, PIN_AUDIENCE, PIN_MODEL_ID and PIN_TEST_ACCESS_TOKEN from that environment. Use HTTPS origins without paths. Use a temporary test learner and a short-lived access token. Set PIN_ALARM_TOPIC for production.
4. Run `python scripts/release-cloud.py preview release`. This deploys the isolated SAM stack, checks unsigned denial and one signed synthetic Mandarin exchange, then deploys the source with its coach endpoint. The script checks the hosted release identifier. Use `preview verify` to recheck. Each signed smoke check can incur model charges.
5. Test email verification, recovery, account deletion, offline restart, concurrent updates and resumed practice on two physical devices. Check that an expired token or unavailable model leads to guided practice. Run a five-turn conversation with a Mandarin reviewer. Record latency and correction quality. Verify backups and a restore on an isolated copy before promotion.
6. For a new production environment bootstrap with production credentials and restricted access. Repeat the configuration for production, using separate tokens and backend. Set PIN_VERIFIED_PREVIEW_SHA to the reviewed Git commit and run `python scripts/release-cloud.py production release`. Do not reuse preview identities or the preview database. Repeat the smoke checks.

## Recovery

The guided command publishes the selected revision with the coach disabled. Run `python scripts/release-cloud.py production guided` to restore guided-only practice. To stop all model traffic immediately, set the deployed coach function's reserved concurrency to zero in AWS as well. A client rollback alone leaves the API reachable. For an app rollback select a known compatible commit, check migrations, and deploy without destructive flags. Recover data separately through a tested backup. Never assume reverting web code reverses database changes.

## Local evidence

After npm ci, run npm run test:all, node tests/cloud_database.mjs and node tests/cloud_config.mjs. The PostgreSQL test uses PGlite with a simulated auth.uid(). Install services/identity/requirements.txt in an isolated Python environment for tests/coach_identity.py. Run tests/coach_service.py, cfn-lint services/template.yaml and PIN_TEST_BUILD=1 python tests/cloud_release.py. tests/cloud_hosted.py requires a fixture build with AMPLIFY_BACKEND_URL=https://preview.example.org and AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.fixture. It blocks external HTTPS requests and inspects the local app shell.
