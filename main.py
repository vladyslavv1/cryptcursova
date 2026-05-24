"""
FastAPI backend for the Diffie-Hellman key exchange visualizer.
Assumes dh_core.py is in the same directory.
Run with: uvicorn main:app --reload
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random

from dh_core import (
    generate_large_prime,
    find_primitive_root,
    mod_exp,
    DHParty,
)

app = FastAPI(title="DH Key Exchange API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response models ─────────────────────────────────────────────────

class ParamsResponse(BaseModel):
    p: str
    g: int
    bits: int


class ExchangeRequest(BaseModel):
    p: str          # sent as string to avoid JS BigInt precision loss
    g: int
    bits: int = 128


class ExchangeResponse(BaseModel):
    alice_private: str
    alice_public: str
    bob_private: str
    bob_public: str
    shared_key: str
    match: bool


class MitmRequest(BaseModel):
    p: str
    g: int


class MitmResponse(BaseModel):
    alice_private: str
    alice_public: str
    bob_private: str
    bob_public: str
    mallory_public: str
    alice_mallory_shared: str   # what Alice thinks is the shared key
    mallory_alice_shared: str   # Mallory's copy of that channel
    bob_mallory_shared: str     # what Bob thinks is the shared key
    mallory_bob_shared: str     # Mallory's copy of that channel
    alice_match: bool
    bob_match: bool


# ── Helpers ───────────────────────────────────────────────────────────────────

def _trunc(n: int, digits: int = 24) -> str:
    """Return a display-safe truncated string for large integers."""
    s = str(n)
    if len(s) <= digits * 2:
        return s
    return f"{s[:digits]}…{s[-8:]}"


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/generate-params", response_model=ParamsResponse)
def generate_params(bits: int = 128):
    """Generate a large safe prime p and a primitive root g."""
    if bits < 32 or bits > 512:
        raise HTTPException(400, "bits must be between 32 and 512")
    try:
        p = generate_large_prime(bits)
        g = find_primitive_root(p)
        return ParamsResponse(p=str(p), g=g, bits=bits)
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/exchange-keys", response_model=ExchangeResponse)
def exchange_keys(req: ExchangeRequest):
    """
    Given shared parameters p and g, generate key pairs for Alice and Bob,
    perform the exchange and compute the shared secret.
    """
    try:
        p = int(req.p)
        g = req.g

        alice = DHParty("Alice", p, g)
        bob   = DHParty("Bob",   p, g)

        alice_shared = alice.compute_shared_key(bob.public_key)
        bob_shared   = bob.compute_shared_key(alice.public_key)

        return ExchangeResponse(
            alice_private=str(alice.private_key),
            alice_public=str(alice.public_key),
            bob_private=str(bob.private_key),
            bob_public=str(bob.public_key),
            shared_key=str(alice_shared),
            match=(alice_shared == bob_shared),
        )
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/mitm-attack", response_model=MitmResponse)
def mitm_attack(req: MitmRequest):
    """
    Simulate a Man-in-the-Middle attack: Mallory intercepts the exchange
    and establishes separate shared keys with Alice and Bob.
    """
    try:
        p = int(req.p)
        g = req.g

        alice   = DHParty("Alice",   p, g)
        bob     = DHParty("Bob",     p, g)
        mallory = DHParty("Mallory", p, g)
        mallory2 = DHParty("Mallory2", p, g)  # second keypair for Bob channel

        # Alice ↔ Mallory (Mallory pretends to be Bob)
        alice.compute_shared_key(mallory.public_key)
        mallory_alice = mallory.compute_shared_key(alice.public_key)

        # Bob ↔ Mallory (Mallory pretends to be Alice)
        bob.compute_shared_key(mallory2.public_key)
        mallory_bob = mallory2.compute_shared_key(bob.public_key)

        return MitmResponse(
            alice_private=str(alice.private_key),
            alice_public=str(alice.public_key),
            bob_private=str(bob.private_key),
            bob_public=str(bob.public_key),
            mallory_public=str(mallory.public_key),
            alice_mallory_shared=str(alice.shared_key),
            mallory_alice_shared=str(mallory_alice),
            bob_mallory_shared=str(bob.shared_key),
            mallory_bob_shared=str(mallory_bob),
            alice_match=(alice.shared_key == mallory_alice),
            bob_match=(bob.shared_key == mallory_bob),
        )
    except Exception as e:
        raise HTTPException(500, str(e))
