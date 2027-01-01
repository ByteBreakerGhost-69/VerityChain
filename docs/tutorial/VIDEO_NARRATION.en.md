# Voice-over script: English

[Video](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@2cee20949634/veritychain-tutorial-en.mp4) · 16:35

The video has no voice yet. This script is for the narrator: every line has a start time and a maximum length.

- **Start** is when the line should begin.
- **Longest** is the number of seconds before the next line. Finishing early is fine.
- The easiest way is one file per number, such as `01.m4a`, `02.m4a`. The timing can be set afterwards.

## 1. Introduction (00:00)

| No. | Start | Longest | Line |
|---|---|---|---|
| 01 | 00:00.4 | 11.7 s | Hello. In this video we take the VerityChain project from GitHub, run it on our own computer, try its features, and test it from start to finish. |
| 02 | 00:12.4 | 12.7 s | VerityChain is a digital credential platform. Organizations issue certificates, owners choose which parts to show, and anyone can check whether they are genuine. |
| 03 | 00:25.4 | 10.3 s | Every command is explained before it runs. If something is refused or can't be done yet, we look at the reason together. |

## 2. The repository on GitHub (00:35)

| No. | Start | Longest | Line |
|---|---|---|---|
| 04 | 00:36.0 | 4.6 s | Part one, getting to know the project on GitHub. |
| 05 | 00:41.0 | 10.9 s | This is the VerityChain page on GitHub. A page like this is called a repository: the place that keeps all project files and their history. |
| 06 | 00:52.2 | 10.4 s | Further down is the README, a short explanation with instructions for running the project. Make a habit of reading it first. |

## 3. Structure, branch, and commits (01:02)

| No. | Start | Longest | Line |
|---|---|---|---|
| 07 | 01:02.9 | 14.0 s | Now the folders. The web folder holds the interface. The server folder holds the backend, which stores data and applies the rules. The contracts folder holds the smart contract. |
| 08 | 01:17.2 | 9.6 s | The e2e folder holds automated browser tests, docs holds the documentation, and the PRD Bundle holds the product design. |
| 09 | 01:27.2 | 9.0 s | The word main here is the name of a branch, a line of work. This project uses one main line. |
| 10 | 01:36.6 | 10.5 s | This is the list of commits. One commit is one recorded change, so we can see what changed and when. |
| 11 | 01:47.4 | 8.4 s | When you open a commit, green marks lines that were added, and red marks lines that were removed. |

## 4. Getting the source address (01:56)

| No. | Start | Longest | Line |
|---|---|---|---|
| 12 | 01:56.2 | 9.4 s | To copy the project to your computer, click the Code button, choose HTTPS, then copy the address. |

## 5. Entering Ubuntu WSL (02:05)

| No. | Start | Longest | Line |
|---|---|---|---|
| 13 | 02:05.9 | 4.2 s | Part two, preparing the project on Ubuntu. |
| 14 | 02:10.4 | 9.5 s | Now to the terminal. This is PowerShell on Windows. The wsl command takes us into Ubuntu. |
| 15 | 02:20.2 | 11.9 s | To keep the screen tidy, we shorten the text in front of the cursor. This only affects the display, and it disappears when the terminal closes. |
| 16 | 02:32.5 | 7.1 s | We make sure we are on Ubuntu by reading the system information. |

## 6. Clone and Git checks (02:39)

| No. | Start | Longest | Line |
|---|---|---|---|
| 17 | 02:39.9 | 10.7 s | Next, we create a folder named belajar, which means learn, and go into it. Mkdir creates a folder, and cd moves into it. |
| 18 | 02:50.9 | 14.8 s | Git clone copies the repository from GitHub to our computer. The extra filter keeps the download small, because old file versions are fetched only when needed. |
| 19 | 03:06.1 | 10.7 s | We enter the project folder, then look at its location and contents. They match what we saw on GitHub. |
| 20 | 03:17.2 | 9.2 s | Git status tells us whether any file has changed. Working tree clean means there are no changes. |
| 21 | 03:26.8 | 11.3 s | Then we look at the branch and the last five commits. The asterisk marks the branch in use. |

## 7. Checking Node.js and npm (03:37)

| No. | Start | Longest | Line |
|---|---|---|---|
| 22 | 03:38.4 | 13.6 s | This project runs on Node.js, and npm installs the libraries. We check their versions. You need Node.js 24 or newer. |
| 23 | 03:52.3 | 13.6 s | Commands and libraries are listed in package.json. This one belongs to the backend. Scripts are the commands, and dependencies are the libraries it needs. |

## 8. Installing dependencies (04:05)

| No. | Start | Longest | Line |
|---|---|---|---|
| 24 | 04:06.3 | 16.4 s | Now we install the libraries. Npm ci installs exactly the versions the project has recorded. Prefix server means the command is for the server folder. |
| 25 | 04:23.0 | 6.2 s | Next, the web interface. |
| 26 | 04:29.5 | 7.2 s | Then the smart contract. |
| 27 | 04:37.1 | 16.9 s | Here npm reports vulnerabilities. Don't ignore them, but understand where they come from: an old version of the zod library used by Hardhat, the tool that builds and tests the contract. It is not part of the server. |
| 28 | 04:54.3 | 7.8 s | The forced fix from npm would downgrade Hardhat and break the project, so we don't run it. |
| 29 | 05:02.5 | 6.8 s | Finally, the library for browser tests. |

## 9. Running the backend (05:09)

| No. | Start | Longest | Line |
|---|---|---|---|
| 30 | 05:09.7 | 3.2 s | Part three, running the app. |
| 31 | 05:13.2 | 13.8 s | Now we start the backend in a second terminal tab. The database is created automatically, so there is nothing else to install. |
| 32 | 05:27.4 | 10.2 s | The server is ready on port 8787. A port is like a door number. This terminal has to stay open. |
| 33 | 05:37.9 | 8.1 s | From another terminal, we ask whether the server is really ready. The answer is ok, true. |

## 10. Running the frontend (05:46)

| No. | Start | Longest | Line |
|---|---|---|---|
| 34 | 05:46.3 | 4.5 s | Next is the frontend, in the third tab. |
| 35 | 05:51.2 | 8.7 s | The address is localhost, port 5173. Localhost means it exists only on this computer, not on the internet. |

## 11. Opening VerityChain (06:00)

| No. | Start | Longest | Line |
|---|---|---|---|
| 36 | 06:00.3 | 7.6 s | We open that address in the browser. This is VerityChain, and the little ghost is its mascot. |
| 37 | 06:08.2 | 11.3 s | The home page explains how it works, privacy, and what can and can't be proven. The names on this page are fictional. |
| 38 | 06:19.9 | 8.9 s | There are two display styles, Smooth and Pixel. The content is the same, only the look changes. |
| 39 | 06:29.1 | 13.7 s | There is also a dark theme. The language follows your location: Indonesian in Indonesia, Chinese in China, and English elsewhere. |

## 12. Creating the admin account (06:42)

| No. | Start | Longest | Line |
|---|---|---|---|
| 40 | 06:43.1 | 3.5 s | Part four, trying every feature. |
| 41 | 06:46.9 | 19.5 s | We will play three roles: the organization admin, the site operator, and Nara, who receives the certificate. All data is made up. First, we sign up as the admin. |
| 42 | 07:06.8 | 14.8 s | The app asks us to check our inbox. In development mode, emails are not sent to the internet. They are saved as files in the server folder. |
| 43 | 07:22.0 | 14.9 s | We read the newest email from the terminal. It contains a confirmation link with a one-time token. The token is hidden on purpose, because anyone who has it could activate this account. |
| 44 | 07:37.2 | 10.7 s | When the link opens, the app asks for the password once more. After that the account is active, and its wallet is still empty. |

## 13. Submitting an organization (07:48)

| No. | Start | Longest | Line |
|---|---|---|---|
| 45 | 07:48.2 | 11.0 s | Not everyone can issue certificates right away. An organization must apply and be reviewed first. |
| 46 | 07:59.6 | 9.6 s | Its status is under review. The site operator does the review, and the server owner grants that right from the terminal. |

## 14. Creating the operator account (08:09)

| No. | Start | Longest | Line |
|---|---|---|---|
| 47 | 08:09.5 | 16.6 s | The operator account is made with the same steps: sign up, open the link in the email, then activate. |
| 48 | 08:26.4 | 11.2 s | The command is refused. This is a safeguard, not a fault. The server is using the database, and two programs must not write to it at once. |
| 49 | 08:38.0 | 22.7 s | So we stop the server with Control C, repeat the command, then start the server again. |

## 15. Approving the organization (09:01)

| No. | Start | Longest | Line |
|---|---|---|---|
| 50 | 09:01.0 | 10.5 s | Now, as the operator, we approve the organization and write down the reason. |
| 51 | 09:11.8 | 10.6 s | The status becomes verified, and its signing key is created automatically. The operator can't see the contents of anyone's certificate. |
| 52 | 09:22.8 | 12.0 s | The blockchain section says not connected. That is correct, because in this mode the app is not connected to a blockchain yet. We test that part later. |

## 16. Templates and issuing (09:35)

| No. | Start | Longest | Line |
|---|---|---|---|
| 53 | 09:35.1 | 8.3 s | Back to the organization admin. We create a template, which is the shape of the certificate. |
| 54 | 09:43.7 | 11.5 s | It has a full name, a field of expertise, and an exam score. The score is marked as sensitive so it starts out hidden. |
| 55 | 09:55.6 | 8.0 s | Now we issue. If the fields are empty, the app refuses and points to the ones that are wrong. |
| 56 | 10:03.9 | 8.5 s | We fill in the data, review it once more, then sign. |
| 57 | 10:12.8 | 9.3 s | The certificate is issued with a code that starts with VC. This code shows only the status, not the contents. |

## 17. Wallet and partial sharing (10:22)

| No. | Start | Longest | Line |
|---|---|---|---|
| 58 | 10:22.5 | 11.5 s | Now it's Nara's turn. Nara signs up with the email the admin used when issuing, then opens the confirmation link. |
| 59 | 10:34.3 | 9.0 s | As soon as the account is active, the certificate is already in the wallet. |
| 60 | 10:43.7 | 11.9 s | Nara wants to show this expertise to the port without revealing the name or the score. We choose share proof, and leave both hidden. |
| 61 | 10:56.0 | 6.5 s | The result is a code that starts with PR, and a QR code that can be scanned. |

## 18. Verifying a credential (11:02)

| No. | Start | Longest | Line |
|---|---|---|---|
| 62 | 11:02.9 | 6.5 s | Now we become the verifier. The result: the proof matches and is still valid. |
| 63 | 11:09.7 | 11.7 s | The field of expertise is visible, but the name and score are not. The app checks the signature and status, not who is presenting it. |
| 64 | 11:21.7 | 4.9 s | With a made-up code, the result is code not found. |
| 65 | 11:27.0 | 7.2 s | Nara can also withdraw access at any time. The code we just saw no longer works. |

## 19. Revoking and the audit trail (11:34)

| No. | Start | Longest | Line |
|---|---|---|---|
| 66 | 11:34.6 | 9.7 s | Suppose some data was wrong. The admin revokes the certificate and writes the reason. |
| 67 | 11:44.6 | 8.6 s | When the certificate code is checked again, the result changes right away to revoked by the issuer. |
| 68 | 11:53.5 | 9.0 s | Every action is recorded in the audit trail. People appear as codes, and certificate contents never end up here. |
| 69 | 12:02.8 | 16.2 s | Templates for diplomas and transcripts don't exist yet. For now, certificates are designed freely, as we just did. The demonstration is done, so we stop both servers. |

## 20. Backend tests (12:19)

| No. | Start | Longest | Line |
|---|---|---|---|
| 70 | 12:19.4 | 3.9 s | Part five, testing everything. |
| 71 | 12:23.7 | 14.0 s | Trying things by hand is not enough. Now the computer does the checking. First, we look for coding mistakes in the backend without running it. |
| 72 | 12:38.0 | 8.9 s | Next, the backend tests. They use a temporary database, so our data is safe. A check mark means it passed. |
| 73 | 12:47.3 | 14.4 s | The last test takes a while, because the server is killed on purpose to make sure the database can still be opened. |
| 74 | 13:02.0 | 4.3 s | All thirty tests passed, and none failed. |

## 21. Frontend checks (13:06)

| No. | Start | Longest | Line |
|---|---|---|---|
| 75 | 13:06.7 | 20.8 s | For the frontend, the build command checks the code and all three languages, then creates the finished version. There are no separate component tests yet, so its behavior is tested in the browser shortly. |

## 22. Smart contract tests (13:27)

| No. | Start | Longest | Line |
|---|---|---|---|
| 76 | 13:27.8 | 12.2 s | Now the smart contract, a small program on a blockchain. This contract stores only a summary of the log, called a Merkle root. No names or grades go in. |
| 77 | 13:40.4 | 8.4 s | We build the contract first. The first time, the compiler is downloaded too. |
| 78 | 13:49.1 | 8.6 s | Then we test it. Runs 256 means the test was repeated 256 times with random numbers. |
| 79 | 13:58.1 | 9.7 s | Twelve tests passed. Among them: only the official writer may add records, and old records can't be overwritten. |

## 23. Local Hardhat blockchain tests (14:07)

| No. | Start | Longest | Line |
|---|---|---|---|
| 80 | 14:08.2 | 14.0 s | Now the server and the contract are tested together. The blockchain is Hardhat, a local network that lives only on this computer. There is no real money and no public transaction. |
| 81 | 14:22.5 | 14.4 s | These tests also imitate bad situations, such as a dead network, a stuck transaction, and data secretly changed in the database. |
| 82 | 14:37.3 | 13.3 s | Twelve tests passed. But remember, this is a local blockchain. Deployment to the public Base Sepolia network hasn't been done, because we have no test ETH yet. |

## 24. Automated browser tests (14:50)

| No. | Start | Longest | Line |
|---|---|---|---|
| 83 | 14:50.9 | 14.4 s | Last, automation testing. The computer opens a browser by itself and repeats almost everything we just did. First, we make sure the test browser is installed. |
| 84 | 15:05.6 | 9.2 s | Then we run the tests. They deploy the contract on local Hardhat, start a temporary server, and play every role. |
| 85 | 15:15.1 | 24.5 s | The blockchain part takes the longest, because records are written at intervals. The test is not stuck. |
| 86 | 15:40.0 | 4.2 s | All twenty-eight checks passed, and none failed. |
| 87 | 15:44.6 | 8.6 s | The tests also saved screenshots. This is the history of a certificate recorded on the local blockchain. |

## 25. Final report and closing (15:53)

| No. | Start | Longest | Line |
|---|---|---|---|
| 88 | 15:53.5 | 3.6 s | The last part, reading the report. |
| 89 | 15:57.5 | 10.5 s | All results are summarized in the test report on GitHub. It lists what passed, the mistakes we found, and what hasn't been tested. |
| 90 | 16:08.3 | 13.5 s | Still to come: deployment to a public network, a trial with the real MetaMask, and a security audit by someone else. So this project is not ready for public use yet. |
| 91 | 16:22.1 | 13.0 s | We took the project from GitHub, ran it, tried its features, and tested it. Good luck trying it yourself, and thank you for watching. |
