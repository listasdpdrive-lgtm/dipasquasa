import Redis from "ioredis";
import { NextResponse } from "next/server";

const PRODUCTS_KEY =
  "productos-admin:user_3Cr6RhHys7DI9mxEjVIhvNIlD4p";

export const dynamic = "force-dynamic";

const ATTRIBUTE_LABELS: Record<string, string> = {
  BRAND: "Marca",
  MODEL: "Modelo",
  PART_NUMBER: "Número de pieza",
  GTIN: "Código universal de producto (GTIN)",
  ITEM_CONDITION: "Estado",
  COLOR: "Color",
  MATERIAL: "Material",
  LINE: "Línea",
  SELLER_SKU: "SKU del vendedor",
  SKU: "SKU",
  OEM: "Número OEM",
  VEHICLE_TYPE: "Tipo de vehículo",
  COMPATIBLE_BRANDS: "Marcas compatibles",
  COMPATIBLE_MODELS: "Modelos compatibles",
  POSITION: "Posición",
  VOLTAGE: "Voltaje",
  POWER: "Potencia",
  LENGTH: "Largo",
  WIDTH: "Ancho",
  HEIGHT: "Alto",
  WEIGHT: "Peso",
  ORIGIN: "Origen",
  WARRANTY_TYPE: "Tipo de garantía",
  WARRANTY_TIME: "Duración de la garantía",
  UNITS_PER_PACK: "Unidades por paquete",
  IS_UNIVERSAL: "Universal",
};

const HIDDEN_ATTRIBUTE_IDS = new Set([
  "VALUE_ADDED_TAX",
  "IMPORT_DUTY",
  "IMPORT_TAX",
  "IMPORT_TAXES",
  "IVA",
]);
const HIDDEN_ATTRIBUTE_NAMES = new Set([
  "value added tax",
  "import duty",
  "impuesto al valor agregado",
  "derecho de importacion",
]);

function normalizeAttributeLabel(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("es");
}

function getAttributeName(attribute: Record<string, unknown>) {
  if (typeof attribute.name === "string" && attribute.name.trim()) {
    return attribute.name.trim();
  }

  if (typeof attribute.id !== "string" || !attribute.id.trim()) {
    return "Especificación";
  }

  const id = attribute.id.trim().toUpperCase();
  return (
    ATTRIBUTE_LABELS[id] ??
    id
      .replace(/[_-]+/g, " ")
      .toLocaleLowerCase("es")
      .replace(/(^|\s)\S/g, (letter) => letter.toLocaleUpperCase("es"))
  );
}

function parseProduct(value: unknown) {
  let item = value;
  if (typeof item === "string") {
    try {
      item = JSON.parse(item);
    } catch {
      return null;
    }
  }

  if (typeof item !== "object" || item === null || !("product" in item)) {
    return null;
  }

  const entry = item as { id?: unknown; product?: unknown };
  if (typeof entry.product !== "object" || entry.product === null) return null;
  const product = entry.product as Record<string, unknown>;
  if (typeof product.title !== "string") return null;

  const pictures = Array.isArray(product.pictures) ? product.pictures : [];
  const image = pictures.find(
    (picture) =>
      typeof picture === "object" &&
      picture !== null &&
      "source" in picture &&
      typeof picture.source === "string"
  ) as { source: string } | undefined;

  const attributes = Array.isArray(product.attributes)
    ? product.attributes
        .filter(
          (attribute): attribute is Record<string, unknown> =>
            typeof attribute === "object" && attribute !== null
        )
        .map((attribute) => ({
          id: typeof attribute.id === "string" ? attribute.id : null,
          name: getAttributeName(attribute),
          value:
            typeof attribute.value_name === "string"
              ? attribute.value_name
              : Array.isArray(attribute.values)
                ? attribute.values
                    .map((value) =>
                      typeof value === "object" &&
                      value !== null &&
                      "name" in value &&
                      typeof value.name === "string"
                        ? value.name
                        : null
                    )
                    .filter((value): value is string => value !== null)
                    .join(", ")
                : null,
        }))
        .filter(
          (attribute): attribute is { id: string | null; name: string; value: string } =>
            typeof attribute.value === "string" && attribute.value.length > 0
        )
        .filter(
          (attribute) =>
            !HIDDEN_ATTRIBUTE_IDS.has(attribute.id?.toUpperCase() ?? "") &&
            !HIDDEN_ATTRIBUTE_NAMES.has(normalizeAttributeLabel(attribute.name))
        )
    : [];

  return {
    id: typeof entry.id === "string" ? entry.id : product.title,
    title: product.title,
    categoryPath: Array.isArray(product.category_path)
      ? product.category_path.filter((part): part is string => typeof part === "string")
      : [],
    price: typeof product.price === "number" ? product.price : null,
    currencyId: typeof product.currency_id === "string" ? product.currency_id : "",
    mercadoLibrePricePercentage:
      typeof product.mercadoLibrePricePercentage === "number"
        ? product.mercadoLibrePricePercentage
        : null,
    availableQuantity:
      typeof product.available_quantity === "number" ? product.available_quantity : null,
    condition: typeof product.condition === "string" ? product.condition : null,
    image: image?.source ?? null,
    pictures: pictures
      .filter(
        (picture): picture is { source: string } =>
          typeof picture === "object" &&
          picture !== null &&
          "source" in picture &&
          typeof picture.source === "string"
      )
      .map((picture) => picture.source),
    description:
      typeof product.description === "string"
        ? product.description
        : typeof product.subtitle === "string"
          ? product.subtitle
          : null,
    permalink:
      typeof product.permalink === "string" ? product.permalink : null,
    attributes,
  };
}

export async function GET() {
  const redisUrl = process.env.REDIS_URL || process.env.DATABASE_REDIS_URL;

  if (!redisUrl) {
    return NextResponse.json(
      { error: "La conexión con Redis no está configurada." },
      { status: 500 }
    );
  }

  const redis = new Redis(redisUrl, {
    connectTimeout: 5000,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });

  try {
    const entries = await redis.lrange(PRODUCTS_KEY, 0, -1);
    const products = entries.map(parseProduct).filter((product) => product !== null);
    return NextResponse.json(products);
  } catch (error) {
    console.error(
      "No se pudieron leer los productos desde Redis:",
      error instanceof Error ? error.name : "Error desconocido"
    );
    return NextResponse.json(
      { error: "No se pudieron cargar los productos desde Redis." },
      { status: 500 }
    );
  } finally {
    redis.disconnect();
  }
}
