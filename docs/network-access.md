# Open the office from other computers (dgxspark_ip:4747)

By default the dashboard listens on the Spark itself only. To reach it from your PC at
`http://<spark-ip>:4747`, turn on network access. It needs a password.

```bash
read -rs -p "Office password: " AI_OFFICE_PASSWORD; export AI_OFFICE_PASSWORD; echo
export AI_OFFICE_HOST=0.0.0.0
./start-it-office.sh
```

Open `http://<spark-ip>:4747`. The browser asks for a login: type any user name and the password.
Without `AI_OFFICE_PASSWORD` the office refuses to start on a network address.

## Safety

- The password is sent as plain HTTP. Use it only on a trusted office network, never over the internet.
- Limit the port to your office network with the firewall, for example:
  `sudo ufw allow from 192.168.1.0/24 to any port 4747 proto tcp` (use your own subnet).
- Anyone with the password controls the office: files, allowed commands and approvals. Use a long one.
- Ten wrong passwords from one address lock that address out for a minute.
- The office key in `office.json` is still required for every API call; the password is an extra layer on top.
- For access from outside the office, use a VPN such as Tailscale, or an SSH tunnel
  (`ssh -L 4747:localhost:4747 user@spark`), and leave network access off.

## Settings

| Variable | Meaning |
|---|---|
| `AI_OFFICE_HOST` | Address to listen on. `0.0.0.0` = all network cards. Default `127.0.0.1` (this computer only). |
| `AI_OFFICE_PASSWORD` | Required whenever `AI_OFFICE_HOST` is not local. Also works on its own as an extra password. |
