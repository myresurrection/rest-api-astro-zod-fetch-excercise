import { useEffect, useState } from "react";
import { initMercadoPago, Wallet } from "@mercadopago/sdk-react";

type Props = {
  productId: string;
  publicKey: string;
};

export default function BuyButton({ productId, publicKey }: Props) {

  const [preferenceId, setPreferenceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    initMercadoPago(publicKey);
  }, [publicKey]);

  const handleBuy = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mp/create-preference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      const data = (await res.json()) as { preferenceId: string };
      setPreferenceId(data.preferenceId);
    } finally {
      setLoading(false);
    }
  };

  if (!preferenceId) {
    return (
      <button
        onClick={handleBuy}
        disabled={loading}
        className="mt-4 rounded bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Generando pago..." : "Comprar con Mercado Pago"}
      </button>
    );
  }

  return <Wallet initialization={{ preferenceId }} />;
}