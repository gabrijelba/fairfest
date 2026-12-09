# FairFest: upute za Web3 (Član 2)

Cilj: do **13:00** tri ugovora rade na Base Sepolia, a developer ima adrese i ABI.
Ugovori su već napisani i testirani lokalno (svi testovi prolaze). Tvoj posao je deploy, postavljanje i testiranje na pravoj mreži.

## Što je u paketu

| Datoteka | Što je |
|---|---|
| `FairKM.sol` | Testni "KM" saldo (ERC-20, 2 decimale: 500 = 5,00 KM) |
| `FestivalPay.sol` | Plaćanje na kućici, podjela prihoda, `lock()`, offline vaučer |
| `FairTicket.sol` | Ulaznica: check-in, preprodaja s granicom cijene, ostali transferi blokirani |
| `abi/*.json` | ABI za developera |
| `test/flow.js` | Lokalni test cijelog toka (samo za referencu) |

---

## Korak 1: Novčanici (10:45–11:00)

Napravi u MetaMasku tri **nova** računa, samo za hackathon:

1. **Server** – deploya ugovore i u demu glumi banku i organizatora. Njegov privatni ključ ide developeru kao `SERVER_PRIVATE_KEY`. Nikad ga ne koristi za pravi novac.
2. **Organizator** – samo prima udio organizatora (da se podjela jasno vidi).
3. **Izlagači** – 3 do 4 računa, po jedan za svaku kućicu Širokog food festivala.

Dodaj mrežu **Base Sepolia** u MetaMask i uzmi testni ETH na Base Sepolia faucetu (npr. Coinbase Developer Platform faucet) za **Server** račun. Dovoljno je malo, ali uzmi odmah jer faucet zna kasniti.

## Korak 2: Remix (11:00–11:30)

1. Otvori https://remix.ethereum.org
2. Napravi tri datoteke i zalijepi kod: `FairKM.sol`, `FestivalPay.sol`, `FairTicket.sol`. Importi `@openzeppelin/...` se u Remixu učitaju sami.
3. **Solidity compiler**: verzija **0.8.24**, uključi **Optimization (200)**, u Advanced postavi **EVM version: cancun**. Kompajliraj sva tri.
4. **Deploy & run**: Environment = **Injected Provider – MetaMask**, račun = **Server**, mreža = Base Sepolia.

## Korak 3: Deploy, ovim redom (11:30–12:00)

| # | Ugovor | Argumenti konstruktora |
|---|---|---|
| 1 | `FairKM` | `admin` = adresa **Servera** |
| 2 | `FestivalPay` | `token_` = adresa FairKM, `organizer_` = adresa **Organizatora** |
| 3 | `FairTicket` | `token_` = adresa FairKM, `admin` = adresa **Servera** |

Odmah zapiši sve tri adrese u zajednički chat. Server automatski dobiva sve uloge (minter, gate, admin), pa ne treba ništa dodjeljivati.

## Korak 4: Postavljanje (12:00–12:30)

U Remixu, na deployanim ugovorima:

**FestivalPay** – registriraj kućice Širokog (vendorId mora biti isti kao `id` u developerovim podacima, dogovori se s Članom 4):
```
registerVendor(1, <adresa izlagača 1>, 9000)   // izlagač dobiva 90 %, organizator 10 %
registerVendor(2, <adresa izlagača 2>, 9000)
registerVendor(3, <adresa izlagača 3>, 8500)
```
**Za demo:** NE pozivaj `lock()` sad. Plaćanja rade tek nakon `lock()`, pa ga pozovi kad je sve registrirano i provjereno (najkasnije do 14:00). Na pozornici ćete pokazati da `registerVendor` poslije zaključavanja pada s greškom `SharesLocked`.

**FairTicket** – vrste ulaznica za Moba fest (cijene u centima FairKM):
```
setTicketType(1, "Moba Fest - dnevna", 2500)    // max preprodaja 25,00 KM
setTicketType(2, "Moba Fest - 3 dana", 6000)    // max preprodaja 60,00 KM
```

**FairKM** – probna nadoplata sebi: `mint(<tvoja adresa>, 5000)` = 50,00 KM.

## Korak 5: Verifikacija na Basescanu (12:30–12:45)

Na https://sepolia.basescan.org pronađi svaki ugovor → Contract → Verify and Publish. Može i preko Remix plugina "Contract Verification". Bez verifikacije žiri na Basescanu vidi samo heksadecimalni kod, a s njom vidi funkcije i događaje.

## Korak 6: thirdweb (12:45–13:00)

1. Na thirdweb dashboardu napravi projekt, uzmi **Client ID** i **Secret key**.
2. Uključi **sponzoriranje naknada (gas sponsorship)** za Base Sepolia. Provjeri radi li na testnetu bez dodavanja kartice.
3. Ako dashboard traži popis dozvoljenih ugovora, dodaj sve tri adrese.

## Korak 7: Predaja developeru (13:00)

Pošalji mu:
```
NEXT_PUBLIC_THIRDWEB_CLIENT_ID=...
THIRDWEB_SECRET_KEY=...
SERVER_PRIVATE_KEY=...            (Server račun)
NEXT_PUBLIC_FAIRKM_ADDRESS=...
NEXT_PUBLIC_FESTIVALPAY_ADDRESS=...
NEXT_PUBLIC_FAIRTICKET_ADDRESS=...
```
plus mapu `abi/` i adrese izlagača s njihovim vendorId.

### Napomene koje developer MORA znati

1. **Iznosi su u centima** (2 decimale). 5,00 KM = `500`.
2. **orderId je `bytes32`**: u frontendu `keccak256(toBytes("order-abc123"))`. Izlagač generira novi orderId za svaku narudžbu, isti se ne može platiti dvaput.
3. **Odobrenje (approve)**: pri prvoj prijavi korisnik jednom, nevidljivo i sponzorirano, mora pozvati `FairKM.approve(FestivalPay, maxUint256)` i `FairKM.approve(FairTicket, maxUint256)`. Bez toga `pay` i `buyResale` padaju.
4. **Plaćanje radi tek nakon `lock()`.** Ako `pay` pada s `NotLocked`, zaključaj ugovor.
5. **Ekran izlagača** prati događaj `Payment` filtriran po `orderId` (indeksiran je).
6. **Korisnička adresa je smart wallet adresa** (thirdweb smart account), ne adresa signera. Na nju se kuje saldo i ulaznica.
7. **QR ulaznice koji se mijenja**: potpis provjeravati thirdwebovom funkcijom `verifySignature` (podržava smart wallete, ERC-1271), a ne običnim `ecrecover`. Provjeriti: potpisnik = `ownerOf(tokenId)`, vrijeme < 30 s, `checkedIn(tokenId) == false`, pa server poziva `checkIn`.
8. **Offline vaučer** (`payWithSig`, EIP-712): domena `name: "FairFest"`, `version: "1"`, `chainId: 84532`, `verifyingContract: FestivalPay`. Tip:
   `Voucher(address payer,uint256 vendorId,uint256 amount,bytes32 orderId,uint256 deadline)`.
   Radi tek kad je smart wallet korisnika deployan, a to se dogodi pri prvom `approve`.
9. **Povrat ostatka**: korisnik zove `FairKM.burn(iznos)`.

## Korak 8: Testiranje na pravoj mreži (poslijepodne)

Prođi ovo s pravim mobitelima čim developer spoji:

- [ ] Prijava Googleom radi, nastaje smart wallet adresa
- [ ] Nadoplata 50 KM → saldo raste
- [ ] Plaćanje 5 KM izlagaču 1 → izlagač +4,50, organizator +0,50
- [ ] Isti QR plaćen drugi put → odbijeno
- [ ] Nakon `lock()`, `registerVendor` pada sa `SharesLocked` (ovo je trenutak za pozornicu)
- [ ] Kupnja ulaznice → ulaznica se pojavi
- [ ] Snimka ekrana QR-a ulaznice nakon 30 s → odbijeno na skeneru
- [ ] Drugi ulaz istom ulaznicom → `AlreadyCheckedIn`
- [ ] Preprodaja iznad granice → `PriceAboveCap`
- [ ] Svaka transakcija ima radnu Basescan poveznicu

## Ako nešto pođe po zlu

| Problem | Rješenje |
|---|---|
| Remix ne nalazi OpenZeppelin import | Osvježi stranicu, provjeri da je compiler 0.8.24 |
| Deploy pada "insufficient funds" | Server nema testni ETH, idi na faucet |
| `pay` pada `NotLocked` | Pozovi `lock()` na FestivalPay |
| `pay` pada na `transferFrom` | Korisnik nije napravio `approve` ili nema saldo |
| `mint` pada s AccessControl greškom | Pozivaš s krivog računa, mora biti Server |
| Sponzoriranje ne radi | Provjeri da je uključeno za Base Sepolia i da su ugovori na popisu |
| Sve je zapelo, a vrijeme ističe | Javi odmah. Demo može ići i s backendom koji šalje transakcije sa Server računa |

## Kad završiš s ugovorima

Ostatak dana si tester i pomoćnik developeru za sve što dira blockchain. Offline vaučer (`payWithSig`) radite **samo** ako sve s popisa u Koraku 8 radi do 18:00.
