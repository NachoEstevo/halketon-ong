import "server-only";

import type { KapsoPlatformEnv } from "@/lib/config/env";
import { getKapsoPlatformEnv } from "@/lib/config/env";
import type { WhatsAppSetupMode } from "@/lib/domain/types";

const platformBaseUrl = "https://api.kapso.ai/platform/v1";

interface Dependencies {
  env?: KapsoPlatformEnv;
  fetch?: typeof fetch;
}

export async function createKapsoCustomer(
  input: { organizationId: string; name: string },
  dependencies: Dependencies = {}
) {
  const response = await kapsoRequest<{ data: { id: string } }>(
    "/customers",
    {
      method: "POST",
      body: {
        customer: {
          name: input.name,
          external_customer_id: input.organizationId
        }
      }
    },
    dependencies
  );

  return { id: response.data.id };
}

export async function createKapsoSetupLink(
  input: {
    customerId: string;
    mode: Exclude<WhatsAppSetupMode, "support">;
  },
  dependencies: Dependencies = {}
) {
  const env = dependencies.env ?? getKapsoPlatformEnv();
  const response = await kapsoRequest<{
    data: { id: string; url: string; expires_at: string };
  }>(
    `/customers/${input.customerId}/setup_links`,
    {
      method: "POST",
      body: {
        setup_link: setupLinkPayload(input.mode, env.NEXT_PUBLIC_APP_URL)
      }
    },
    { ...dependencies, env }
  );

  return {
    id: response.data.id,
    url: response.data.url,
    expiresAt: response.data.expires_at
  };
}

export async function createKapsoPhoneWebhook(
  input: { phoneNumberId: string; url: string; secret: string },
  dependencies: Dependencies = {}
) {
  const response = await kapsoRequest<{ data: { id: string } }>(
    `/whatsapp/phone_numbers/${input.phoneNumberId}/webhooks`,
    {
      method: "POST",
      body: {
        whatsapp_webhook: {
          kind: "kapso",
          url: input.url,
          events: ["whatsapp.message.received"],
          secret_key: input.secret
        }
      }
    },
    dependencies
  );

  return { id: response.data.id };
}

export function mapKapsoSetupFailure(errorCode: string | null | undefined) {
  if (errorCode === "link_expired" || errorCode === "already_used") {
    return "El link vencio. Generamos uno nuevo.";
  }
  if (errorCode === "phone_verification_failed") {
    return "No se pudo verificar el telefono. Te ayudamos a resolverlo.";
  }
  if (errorCode === "facebook_auth_failed") {
    return "La conexion se cancelo antes de terminar. Podes reintentarlo.";
  }
  if (errorCode === "waba_limit_reached") {
    return "La cuenta de Meta llego a su limite de WhatsApp Business. Te ayudamos a revisarlo.";
  }
  if (errorCode === "token_exchange_failed") {
    return "Meta no termino de entregar el acceso. Te ayudamos a resolverlo.";
  }
  return "No pudimos completar la conexion de WhatsApp. Te ayudamos a resolverlo.";
}

async function kapsoRequest<T>(
  path: string,
  request: { method: "POST"; body: unknown },
  dependencies: Dependencies
) {
  const env = dependencies.env ?? getKapsoPlatformEnv();
  const fetchImpl = dependencies.fetch ?? fetch;
  const response = await fetchImpl(`${platformBaseUrl}${path}`, {
    method: request.method,
    headers: {
      "X-API-Key": env.KAPSO_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(request.body)
  });

  const body = (await response.json()) as T;
  if (!response.ok) {
    throw new Error(`Kapso Platform request failed: ${JSON.stringify(body)}`);
  }

  return body;
}

function setupLinkPayload(
  mode: Exclude<WhatsAppSetupMode, "support">,
  appUrl: string
) {
  const base = {
    success_redirect_url: `${appUrl}/onboarding/whatsapp/success`,
    failure_redirect_url: `${appUrl}/onboarding/whatsapp/failed`
  };

  if (mode === "provision_new") {
    return {
      ...base,
      allowed_connection_types: ["dedicated"],
      provision_phone_number: true
    };
  }

  return {
    ...base,
    allowed_connection_types: ["coexistence"]
  };
}
