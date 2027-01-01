import { jsonError, jsonSuccess } from "@/lib/api-response";
import { verifyWompiEventSignature } from "@/lib/wompi";
import { applyWompiTransaction } from "@/services/checkout.service";

type WompiEvent = {
  event?: string;
  data?: {
    transaction?: {
      id?: string;
      status?: string;
      reference?: string;
    };
  };
  timestamp?: number;
  signature?: { checksum?: string; properties?: string[] };
};

export async function POST(request: Request) {
  let event: WompiEvent;

  try {
    event = (await request.json()) as WompiEvent;
  } catch {
    return jsonError("El evento no es válido", 400);
  }

  if (!verifyWompiEventSignature(event)) {
    return jsonError("La firma del evento no es válida", 401);
  }

  const transaction = event.data?.transaction;

  if (!transaction?.id || !transaction.status || !transaction.reference) {
    return jsonError("Falta la transacción", 400);
  }

  try {
    await applyWompiTransaction({
      reference: transaction.reference,
      transactionId: transaction.id,
      status: transaction.status,
    });
    return jsonSuccess({ received: true });
  } catch (error) {
    console.error("Wompi webhook failed", error);
    return jsonError("No se pudo registrar el pago", 500);
  }
}
