package com.elearn.lms.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private static final String OLD_PUBLIC_SECRET = "ZmFrZV9qb3Nlc19zZWNyZXRfMzJieXRlc19iYXNlNjQ=";
    private final Key key;
    private final long expirationMs;

    public JwtService(@Value("${app.jwt.secret:}") String secret,
                      @Value("${app.jwt.expirationMs:86400000}") long expirationMs) {
        try {
            if (secret.isBlank() || OLD_PUBLIC_SECRET.equals(secret)) throw new IllegalArgumentException();
            byte[] bytes = Decoders.BASE64.decode(secret);
            if (bytes.length < 32 || expirationMs <= 0) throw new IllegalArgumentException();
            this.key = Keys.hmacShaKeyFor(bytes);
            this.expirationMs = expirationMs;
        } catch (RuntimeException ex) {
            throw new IllegalArgumentException("Set APP_JWT_SECRET to a new Base64-encoded random key of at least 32 bytes and a positive JWT lifetime");
        }
    }

    public Claims parse(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token).getBody();
    }
    public String extractUsername(String token) { return parse(token).getSubject(); }
    public <T> T extractClaim(String token, Function<Claims, T> resolver) { return resolver.apply(parse(token)); }

    public String generateToken(String subject, Map<String, Object> extraClaims, String passwordHash) {
        var claims = new HashMap<>(extraClaims);
        claims.put("cv", credentialStamp(passwordHash));
        Date now = new Date();
        return Jwts.builder().setClaims(claims).setSubject(subject).setIssuedAt(now)
            .setExpiration(new Date(now.getTime() + expirationMs)).signWith(key, SignatureAlgorithm.HS256).compact();
    }

    public boolean matchesAccount(Claims claims, AccountPrincipal account) {
        String stamp = claims.get("cv", String.class);
        return account.email().equals(claims.getSubject()) && stamp != null
            && MessageDigest.isEqual(stamp.getBytes(StandardCharsets.US_ASCII), credentialStamp(account.passwordHash()).getBytes(StandardCharsets.US_ASCII));
    }

    private String credentialStamp(String passwordHash) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key.getEncoded(), "HmacSHA256"));
            return Base64.getEncoder().encodeToString(mac.doFinal(passwordHash.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) { throw new IllegalStateException("Unable to validate account credentials", ex); }
    }
}
