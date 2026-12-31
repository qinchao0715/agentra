# 000010 decisions

Status: current

## D-001: GitHub webhook first

Decision: first external connector is GitHub webhook.

Reason: Slack/Linear connectors require additional auth and SDKs. GitHub
webhook proves external conversation persistence and HTTP receive.

## D-002: No webhook signature

Decision: first webhook does not validate GitHub signature.

Reason: signature validation and secret management are security work for a
later hardening feature.
