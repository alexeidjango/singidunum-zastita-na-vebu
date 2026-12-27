# Safe Notes

Zaštićeni veb-servis za lične beleške. Korisnik može da napravi nalog, prijavi se
i upravlja isključivo sopstvenim beleškama: dodaje ih, pregleda, menja, briše i
preuzima kao HTML.

Projekat za Kolokvijum 2 iz predmeta Zaštita na vebu, Univerzitet Singidunum, 2026.
Autor: Alexey Melnikov, 2023203407

## Prezentacija i snimak

- [Prezentacija (PDF)](docs/ZNV-K2-prezentacija.pdf)
- [Snimak rada aplikacije (MP4)](docs/ZNV-K2-snimak.mp4), 5:48



https://github.com/user-attachments/assets/45025187-f492-42da-869b-4fdb7432d169



## Šta je potrebno

Node.js 26 ili noviji. Baza je SQLite, ugrađena u Node.js (`node:sqlite`).

## Podešavanje

U korenu projekta treba da postoji fajl `.env` (primer je u `.env.example`):

```
PORT=3000
ORIGIN=http://127.0.0.1:3000
JWT_SECRET=ovde-upisati-tajnu
```

- `PORT`: port na kom server radi
- `ORIGIN`: jedini dozvoljeni origin, bez kose crte na kraju
- `JWT_SECRET`: tajna za potpisivanje tokena, najmanje 32 karaktera

Nova tajna može da se napravi komandom `openssl rand -hex 32`.

## Instalacija i pokretanje

```
npm install
npm start
```

Aplikacija je dostupna na adresi iz `ORIGIN`, na primer http://127.0.0.1:3000.
`localhost` je za pregledač drugi origin, pa preko njega aplikacija neće raditi.

## Ostale komande

```
npm run dev    # pokretanje uz automatsko ponovno učitavanje
npm test       # provera TypeScript tipova
```

Podaci se čuvaju u fajlu `notes.sqlite`, koji nastaje pri prvom pokretanju.

## Zaštita

- Lozinke se čuvaju samo kao bcrypt heš.
- Access token važi 15 minuta, a refresh token je u HttpOnly i SameSite kolačiću.
- Odjava poništava refresh token na serveru.
- Svi SQL upiti su parametrizovani, a vlasništvo nad beleškom proverava se u upitu.
- Helmet šalje bezbednosna zaglavlja, uključujući CSP, na svaki odgovor.
- Zahtevi sa drugih origin-a odbijaju se sa statusom 403.
- Posle pet neuspešnih prijava za 15 minuta sa iste IP adrese server vraća 429.

## Napomena

Korisnički interfejs (folder `public`) auto-generisan je (koristio sam Claude).
