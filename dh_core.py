"""
Курсова робота: Засоби генерування та обміну сеансовими ключами
             за протоколом Діффі-Хеллмана

Автор: [Ваше ім'я]
"""

import random
import time
import sys

# ─────────────────────────────────────────────────────────────────────────────
# УТИЛІТИ
# ─────────────────────────────────────────────────────────────────────────────

def is_prime(n: int, k: int = 20) -> bool:
    """
    Тест Міллера–Рабіна на простоту числа n.
    k — кількість ітерацій (чим більше, тим точніше).
    """
    if n < 2:
        return False
    if n == 2 or n == 3:
        return True
    if n % 2 == 0:
        return False

    # Записуємо n-1 у вигляді 2^r * d
    r, d = 0, n - 1
    while d % 2 == 0:
        r += 1
        d //= 2

    # k ітерацій тесту
    for _ in range(k):
        a = random.randrange(2, n - 1)
        x = pow(a, d, n)  # швидке модульне піднесення до степеня

        if x == 1 or x == n - 1:
            continue
        for _ in range(r - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def generate_large_prime(bits: int = 256) -> int:
    """Генерує велике просте число заданої бітової довжини."""
    while True:
        # Генеруємо випадкове непарне число потрібної довжини
        candidate = random.getrandbits(bits) | (1 << (bits - 1)) | 1
        if is_prime(candidate):
            return candidate


def find_primitive_root(p: int) -> int:
    """
    Знаходить первісний корінь (генератор) g для простого числа p.
    Використовує спрощений метод — перебір малих значень.
    Для простих чисел (p-1)/2 теж просте (безпечне просте число)
    перевіряємо тільки показники 2 та (p-1)/2.
    """
    phi = p - 1
    # Прості дільники phi (для безпечного простого числа p=2q+1: {2, q})
    factors = [2, phi // 2]

    for g in range(2, p):
        # g є первісним коренем, якщо g^(phi/f) != 1 mod p для кожного f
        if all(pow(g, phi // f, p) != 1 for f in factors):
            return g
    raise ValueError("Первісний корінь не знайдено")


def mod_exp(base: int, exp: int, mod: int) -> int:
    """Швидке модульне піднесення до степеня: base^exp mod mod."""
    return pow(base, exp, mod)  # вбудована функція Python оптимізована


# ─────────────────────────────────────────────────────────────────────────────
# ПРОТОКОЛ ДІФФІ-ХЕЛЛМАНА
# ─────────────────────────────────────────────────────────────────────────────

class DHParty:
    """
    Учасник протоколу Діффі-Хеллмана.

    Атрибути:
        name        — ім'я учасника
        p, g        — спільні публічні параметри
        private_key — секретний (приватний) ключ
        public_key  — відкритий ключ = g^private_key mod p
        shared_key  — спільний сесійний ключ (після обміну)
    """

    def __init__(self, name: str, p: int, g: int, key_bits: int = 256):
        self.name = name
        self.p = p
        self.g = g
        self.shared_key: int | None = None

        # Генерація приватного ключа: випадкове число в [2, p-2]
        self.private_key = random.randrange(2, p - 1)

        # Обчислення відкритого ключа: g^a mod p
        self.public_key = mod_exp(g, self.private_key, p)

    def compute_shared_key(self, other_public_key: int) -> int:
        """
        Обчислює спільний секрет на основі відкритого ключа іншої сторони.
        K = other_public_key^private_key mod p
        """
        self.shared_key = mod_exp(other_public_key, self.private_key, self.p)
        return self.shared_key


# ─────────────────────────────────────────────────────────────────────────────
# ДЕМОНСТРАЦІЯ ПРОТОКОЛУ
# ─────────────────────────────────────────────────────────────────────────────

def separator(char="─", width=70):
    print(char * width)

def print_step(step: int, title: str):
    print()
    separator("═")
    print(f"  КРОК {step}: {title}")
    separator("═")

def truncate(n: int, digits: int = 20) -> str:
    """Скорочує велике число для зручного виводу."""
    s = str(n)
    if len(s) <= digits * 2:
        return s
    return f"{s[:digits]}...{s[-10:]} ({len(s)} цифр)"


def run_demo(bits: int = 128):
    """Повна демонстрація протоколу Діффі-Хеллмана."""

    print()
    separator("═")
    print("  ПРОТОКОЛ ОБМІНУ КЛЮЧАМИ ДІФФІ-ХЕЛЛМАНА")
    print("  Курсова робота з криптографії")
    separator("═")
    print(f"\n  Бітова довжина простого числа: {bits} біт")

    # ── КРОК 1: Генерація спільних параметрів ────────────────────────────────
    print_step(1, "ГЕНЕРАЦІЯ СПІЛЬНИХ ПАРАМЕТРІВ (p, g)")

    print("  Генерую велике просте число p...", end="", flush=True)
    t0 = time.time()
    p = generate_large_prime(bits)
    print(f" готово ({time.time() - t0:.2f} с)")

    print("  Знаходжу первісний корінь g...", end="", flush=True)
    t0 = time.time()
    g = find_primitive_root(p)
    print(f" готово ({time.time() - t0:.2f} с)")

    print(f"\n  p = {truncate(p)}")
    print(f"  g = {g}")
    print(f"\n  ℹ  Ці параметри є ВІДКРИТИМИ — їх можуть бачити всі,")
    print(f"     включаючи зловмисника.")

    # ── КРОК 2: Генерація приватних ключів ───────────────────────────────────
    print_step(2, "ГЕНЕРАЦІЯ ПРИВАТНИХ КЛЮЧІВ")

    alice = DHParty("Аліса", p, g)
    bob   = DHParty("Боб",   p, g)

    print(f"  Аліса обирає приватний ключ (a): {truncate(alice.private_key)}")
    print(f"  Боб   обирає приватний ключ (b): {truncate(bob.private_key)}")
    print(f"\n  🔒 Ці числа — СУВОРО СЕКРЕТНІ. Ніхто, крім власника,")
    print(f"     їх не знає і не передає по мережі.")

    # ── КРОК 3: Обчислення відкритих ключів ──────────────────────────────────
    print_step(3, "ОБЧИСЛЕННЯ ВІДКРИТИХ КЛЮЧІВ")

    print(f"  Аліса обчислює: A = g^a mod p")
    print(f"  Аліса: A = {truncate(alice.public_key)}")
    print()
    print(f"  Боб   обчислює: B = g^b mod p")
    print(f"  Боб:   B = {truncate(bob.public_key)}")

    # ── КРОК 4: Обмін відкритими ключами ─────────────────────────────────────
    print_step(4, "ОБМІН ВІДКРИТИМИ КЛЮЧАМИ (по відкритому каналу)")

    print(f"  Аліса → надсилає A → Боб")
    print(f"  Боб   → надсилає B → Аліса")
    print(f"\n  ℹ  Зловмисник бачить: p, g, A, B —")
    print(f"     але не може відновити a чи b (задача дискретного логарифма).")

    # ── КРОК 5: Обчислення спільного секрету ─────────────────────────────────
    print_step(5, "ОБЧИСЛЕННЯ СПІЛЬНОГО СЕСІЙНОГО КЛЮЧА")

    alice_shared = alice.compute_shared_key(bob.public_key)
    bob_shared   = bob.compute_shared_key(alice.public_key)

    print(f"  Аліса обчислює: K = B^a mod p = {truncate(alice_shared)}")
    print()
    print(f"  Боб   обчислює: K = A^b mod p = {truncate(bob_shared)}")

    # ── Перевірка збігу ───────────────────────────────────────────────────────
    print()
    separator()
    if alice_shared == bob_shared:
        print("  ✅  УСПІХ! Спільні ключі ЗБІГАЮТЬСЯ!")
        print()
        print(f"  Спільний ключ K = {truncate(alice_shared)}")
        print()
        print("  Аліса і Боб тепер мають ОДНАКОВИЙ секретний ключ,")
        print("  хоча ніколи не передавали його по мережі.")
    else:
        print("  ❌  ПОМИЛКА: ключі не збіглися!")
    separator()

    # ── Математичне пояснення ─────────────────────────────────────────────────
    print()
    print("  ЧОМУ ЦЕ ПРАЦЮЄ?")
    separator("─")
    print("  Аліса рахує: K = B^a mod p = (g^b)^a mod p = g^(ab) mod p")
    print("  Боб   рахує: K = A^b mod p = (g^a)^b mod p = g^(ab) mod p")
    print()
    print("  Обидва отримують g^(ab) mod p — один і той самий результат!")
    print("  Безпека: відновити a з A=g^a mod p — це задача дискретного")
    print("  логарифма, яка вважається обчислювально складною.")
    separator("─")

    return alice, bob


# ─────────────────────────────────────────────────────────────────────────────
# ДЕМОНСТРАЦІЯ АТАКИ «ЛЮДИНА ПОСЕРЕДИНІ»
# ─────────────────────────────────────────────────────────────────────────────

def mitm_demo(bits: int = 64):
    """Демонстрація атаки Man-in-the-Middle на базовий DH."""
    print()
    separator("═")
    print("  АТАКА «ЛЮДИНА ПОСЕРЕДИНІ» (Man-in-the-Middle)")
    separator("═")
    print()

    p = generate_large_prime(bits)
    g = find_primitive_root(p)
    print(f"  Спільні параметри: p={truncate(p)}, g={g}")
    print()

    alice   = DHParty("Аліса",    p, g)
    bob     = DHParty("Боб",      p, g)
    mallory = DHParty("Меллорі",  p, g)  # зловмисник

    print("  Аліса надсилає A → [Меллорі перехоплює] → Боб")
    print("  Боб   надсилає B → [Меллорі перехоплює] → Аліса")
    print()

    # Меллорі встановлює окремі ключі з кожним
    mallory_alice_key = mallory.compute_shared_key(alice.public_key)
    mallory_bob_key   = DHParty("Меллорі2", p, g)
    mallory_bob_key_val = mallory_bob_key.compute_shared_key(bob.public_key)

    alice.compute_shared_key(mallory.public_key)   # Аліса думає, що це Боб
    bob.compute_shared_key(mallory.public_key)      # Боб думає, що це Аліса

    print(f"  Ключ Аліса–Меллорі:  {truncate(alice.shared_key)}")
    print(f"  Ключ Меллорі–Аліса:  {truncate(mallory_alice_key)}")
    print(f"  Збіг: {'✅' if alice.shared_key == mallory_alice_key else '❌'}")
    print()
    print("  ⚠️  Меллорі читає ВСІ повідомлення між Алісою та Бобом!")
    print("  Захист: цифрові підписи / сертифікати (TLS/PKI).")
    separator("─")


# ─────────────────────────────────────────────────────────────────────────────
# ТОЧКА ВХОДУ
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    # Можна передати розмір ключа як аргумент: python diffie_hellman.py 256
    bits = int(sys.argv[1]) if len(sys.argv) > 1 else 128

    run_demo(bits=bits)

    print()
    answer = input("  Показати демонстрацію атаки MitM? (y/n): ").strip().lower()
    if answer == "y":
        mitm_demo(bits=64)  # менший розмір для швидкості

    print("\n  Кінець демонстрації.\n")