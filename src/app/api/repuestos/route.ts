import Redis from "ioredis";
import { NextResponse } from "next/server";

const CATEGORIES_KEY =
  "productos-admin-categorias:user_3Cr6RhHys7DI9mxEjVIhvNIlD4p";

type Category = {
  id: string;
  name: string;
  parentId: string | null;
};

export const dynamic = "force-dynamic";

function isCategoryList(value: unknown): value is Category[] {
  if (!Array.isArray(value)) return false;

  const ids = new Set<string>();
  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("id" in item) ||
      typeof item.id !== "string" ||
      !item.id.trim() ||
      !("name" in item) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      !("parentId" in item) ||
      (item.parentId !== null && typeof item.parentId !== "string") ||
      ids.has(item.id)
    ) {
      return false;
    }
    ids.add(item.id);
  }

  const categories = value as Category[];
  const categoriesById = new Map(categories.map((item) => [item.id, item]));

  for (const category of categories) {
    if (category.parentId !== null && !categoriesById.has(category.parentId)) {
      return false;
    }

    const ancestors = new Set<string>();
    let current: Category | undefined = category;
    while (current) {
      if (ancestors.has(current.id)) return false;
      ancestors.add(current.id);
      current =
        current.parentId === null
          ? undefined
          : categoriesById.get(current.parentId);
    }
  }

  return true;
}

export async function GET() {
  const redisUrl = process.env.REDIS_URL || process.env.DATABASE_REDIS_URL;

  if (!redisUrl) {
    console.error("Faltan REDIS_URL o DATABASE_REDIS_URL.");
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
    const storedValue = await redis.get(CATEGORIES_KEY);

    if (storedValue === null) {
      return NextResponse.json(
        { error: "No se encontraron categorías en Redis." },
        { status: 404 }
      );
    }

    let categories: unknown = storedValue;
    if (typeof storedValue === "string") {
      try {
        categories = JSON.parse(storedValue);
      } catch {
        return NextResponse.json(
          { error: "Los datos de categorías en Redis no son JSON válido." },
          { status: 502 }
        );
      }
    }

    if (!isCategoryList(categories)) {
      return NextResponse.json(
        { error: "Los datos de categorías en Redis tienen un formato inválido." },
        { status: 502 }
      );
    }

    return NextResponse.json(categories);
  } catch (error) {
    console.error(
      "No se pudieron leer las categorías desde Redis:",
      error instanceof Error ? error.name : "Error desconocido"
    );
    return NextResponse.json(
      { error: "No se pudieron cargar las categorías desde Redis." },
      { status: 500 }
    );
  } finally {
    redis.disconnect();
  }
}