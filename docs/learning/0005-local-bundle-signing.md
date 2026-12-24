# Learning note: local bundle signing

- Concept: keep secret key material in an owner-only file, verify the data before signing it, and self-check the signature before writing it.
- Why this choice: a signing command that accepts keys in arguments or environment variables leaks secrets through shell history and process listings.
- Alternative rejected: auto-writing the public key into the bundle or trust store, which lets the signer choose their own trust.
- What changes at 10x: keys move into a secure store or hardware token, and signing becomes an audited service.
- Read next: OpenSSH `ssh-keygen -Y sign` file-permission handling and sigstore key management guidance.
