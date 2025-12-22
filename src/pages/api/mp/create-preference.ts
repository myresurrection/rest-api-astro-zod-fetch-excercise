// src/pages/api/mp/create-preference.ts
import type { APIRoute } from "astro";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { ProductSchema, type Product } from "../../../types";

type Body = {
  productId: string;
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const { productId } = (await request.json()) as Body;

    if (!productId) {
      return new Response(JSON.stringify({ error: "Missing productId" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // ✅ URL base (absoluta) para back_urls + notification_url
    const rawSiteUrl = import.meta.env.PUBLIC_SITE_URL;
    const siteUrl = rawSiteUrl ? rawSiteUrl.replace(/\/$/, "") : new URL(request.url).origin;
    
    const backUrls = {
      success: `${siteUrl}/products/${productId}`,
      pending: `${siteUrl}/products/${productId}`,
      failure: `${siteUrl}/products/${productId}`,
    };

    // 🔐 Traemos el producto desde la API real y validamos con Zod
    const res = await fetch(`https://fakestoreapi.com/products/${productId}`);
    if (!res.ok) {
      return new Response(JSON.stringify({ error: "Product not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const rawProduct = await res.json();
    const product: Product = ProductSchema.parse(rawProduct);

    // ✅ Access token obligatorio
    const accessToken = import.meta.env.MP_ACCESS_TOKEN;
    if (!accessToken) {
      return new Response("MP_ACCESS_TOKEN is missing", { status: 500 });
    }

    const mp = new MercadoPagoConfig({ accessToken });
    const preference = new Preference(mp);

    const result = await preference.create({
      body: {
        items: [
          {
            id: String(product.id),
            title: product.title,
            quantity: 1,
            unit_price: product.price,
            currency_id: "ARS",
          },
        ],
        back_urls: backUrls,
        external_reference: `product_${product.id}_${Date.now()}`,

        // ⚠️ En local, Mercado Pago NO puede pegarle a tu localhost.
        // Si estás en local, comentá notification_url o usá un túnel (ngrok/cloudflared).
        // notification_url: new URL("/api/mp/webhook", siteUrl).toString(),
      },
    });

    return new Response(
      JSON.stringify({ preferenceId: result.id, backUrls }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[MP CREATE PREF ERROR]", error);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};