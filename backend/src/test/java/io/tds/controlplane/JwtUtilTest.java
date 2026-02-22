package io.tds.controlplane;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.tds.controlplane.security.JwtUtil;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Date;

class JwtUtilTest {

    @Test
    void jwtValidationAndSubjectBinding() {
        JwtUtil jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "test-secret");

        String token = Jwts.builder()
                .setSubject("tenant-a")
                .setIssuedAt(new Date())
                .signWith(SignatureAlgorithm.HS256, "test-secret")
                .compact();

        Assertions.assertTrue(jwtUtil.validate(token));
        Assertions.assertEquals("tenant-a", jwtUtil.parse(token).getSubject());
    }
}
