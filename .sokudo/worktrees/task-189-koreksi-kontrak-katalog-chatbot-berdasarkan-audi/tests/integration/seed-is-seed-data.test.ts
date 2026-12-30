import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";


describe("seed menghormati isSeedData (21.1)", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("review asli pengguna selamat dari deleteMany scope seed", async () => {
    const user = await prisma.user.create({
      data: { email: `${unique("user")}@test.dev`, name: "User Asli" },
    });
    const seedUser = await prisma.user.create({
      data: { email: `${unique("seed")}@seed.local`, name: "Reviewer Seed" },
    });
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: unique("brand") },
    });
    const parfum = await prisma.parfum.create({
      data: {
        name: unique("Parfum"),
        slug: unique("parfum"),
        brandId: brand.id,
        rating: 0,
        longevityLabel: "Sedang (5–8 jam)",
        emoji: "🧴",
        bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
        concentration: "Eau de Parfum (EDP): 10–20%",
        sillage: "Sedang",
        gender: "UNISEX",
        description: "Parfum untuk test scope isSeedData.",
        price: 100000,
        volume: 100,
        stock: 10,
      },
    });

    const realReview = await prisma.review.create({
      data: {
        parfumId: parfum.id,
        userId: user.id,
        rating: 5,
        text: "Review asli pengguna yang cukup panjang.",
      },
    });
    await prisma.review.create({
      data: {
        parfumId: parfum.id,
        userId: seedUser.id,
        rating: 4,
        text: "Review dummy dari seed.",
        isSeedData: true,
      },
    });

    await prisma.review.deleteMany({
      where: { parfumId: parfum.id, isSeedData: true },
    });

    expect(
      await prisma.review.findUnique({ where: { id: realReview.id } })
    ).not.toBeNull();
    expect(
      await prisma.review.count({
        where: { parfumId: parfum.id, isSeedData: true },
      })
    ).toBe(0);
  });

  it("vote performa asli pengguna bertanda isSeedData false", async () => {
    const user = await prisma.user.create({
      data: { email: `${unique("voter")}@test.dev`, name: "Voter Asli" },
    });
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: unique("brand") },
    });
    const parfum = await prisma.parfum.create({
      data: {
        name: unique("Parfum"),
        slug: unique("parfum"),
        brandId: brand.id,
        rating: 0,
        longevityLabel: "Sedang (5–8 jam)",
        emoji: "🧴",
        bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
        concentration: "Eau de Parfum (EDP): 10–20%",
        sillage: "Sedang",
        gender: "UNISEX",
        description: "Parfum untuk test vote isSeedData.",
        price: 100000,
        volume: 100,
        stock: 10,
      },
    });

    const vote = await prisma.performanceVote.create({
      data: { parfumId: parfum.id, userId: user.id, longevity: 5, sillage: 4, projection: 4 },
    });
    expect(vote.isSeedData).toBe(false);
  });
});
