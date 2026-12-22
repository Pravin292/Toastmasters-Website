package com.rathinam.toastmasters.support;

import java.io.*;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * A minimal SMTP server for tests: speaks enough of the protocol for Jakarta Mail (no TLS, no auth), keeps each
 * received message's raw text, and can be told to reject messages to test delivery failures. Not for production.
 */
public final class FakeSmtpServer implements Closeable {

    public record Received(String from, List<String> to, String raw) {}

    private final ServerSocket socket;
    private final List<Received> received = new CopyOnWriteArrayList<>();
    private volatile boolean reject;
    private final Thread thread;

    public FakeSmtpServer() throws IOException {
        socket = new ServerSocket(0);
        thread = new Thread(this::serve, "fake-smtp");
        thread.setDaemon(true);
        thread.start();
    }

    public int port() { return socket.getLocalPort(); }
    public List<Received> received() { return received; }
    public void clear() { received.clear(); }
    /** When true, every message is refused at DATA with a permanent error (as a misconfigured server would). */
    public void reject(boolean on) { reject = on; }

    private void serve() {
        while (!socket.isClosed()) {
            try (Socket c = socket.accept()) {
                c.setSoTimeout(10_000);
                session(c);
            } catch (IOException ignored) {
                // closed, or a client hung up
            }
        }
    }

    private void session(Socket c) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8));
        Writer out = new OutputStreamWriter(c.getOutputStream(), StandardCharsets.UTF_8);
        reply(out, "220 fake-smtp ready");
        String from = null;
        List<String> to = new CopyOnWriteArrayList<>();
        String line;
        while ((line = in.readLine()) != null) {
            String cmd = line.toUpperCase();
            if (cmd.startsWith("EHLO") || cmd.startsWith("HELO")) {
                reply(out, "250-fake-smtp\r\n250 8BITMIME");
            } else if (cmd.startsWith("MAIL FROM:")) {
                from = line.substring(10).trim();
                to.clear();
                reply(out, "250 OK");
            } else if (cmd.startsWith("RCPT TO:")) {
                to.add(line.substring(8).trim());
                reply(out, "250 OK");
            } else if (cmd.equals("DATA")) {
                if (reject) { reply(out, "554 5.7.1 Message rejected (test)"); continue; }
                reply(out, "354 End data with <CR><LF>.<CR><LF>");
                StringBuilder raw = new StringBuilder();
                String d;
                while ((d = in.readLine()) != null && !d.equals(".")) raw.append(d.startsWith("..") ? d.substring(1) : d).append("\r\n");
                received.add(new Received(from, List.copyOf(to), raw.toString()));
                reply(out, "250 OK queued");
            } else if (cmd.equals("RSET") || cmd.equals("NOOP")) {
                reply(out, "250 OK");
            } else if (cmd.equals("QUIT")) {
                reply(out, "221 Bye");
                return;
            } else {
                reply(out, "502 Not implemented");
            }
        }
    }

    private static void reply(Writer out, String s) throws IOException {
        out.write(s + "\r\n");
        out.flush();
    }

    @Override public void close() throws IOException { socket.close(); }
}
