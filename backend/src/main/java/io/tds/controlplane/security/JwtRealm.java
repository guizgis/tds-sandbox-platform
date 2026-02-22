package io.tds.controlplane.security;

import io.jsonwebtoken.Claims;
import org.apache.shiro.authc.AuthenticationException;
import org.apache.shiro.authc.AuthenticationInfo;
import org.apache.shiro.authc.AuthenticationToken;
import org.apache.shiro.authc.SimpleAuthenticationInfo;
import org.apache.shiro.realm.AuthenticatingRealm;
import org.springframework.stereotype.Component;

@Component
public class JwtRealm extends AuthenticatingRealm {
    private final JwtUtil jwtUtil;

    public JwtRealm(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    public boolean supports(AuthenticationToken token) {
        return token instanceof JwtToken;
    }

    @Override
    protected AuthenticationInfo doGetAuthenticationInfo(AuthenticationToken token) throws AuthenticationException {
        String raw = (String) token.getCredentials();
        if (!jwtUtil.validate(raw)) {
            throw new AuthenticationException("invalid jwt token");
        }
        Claims claims = jwtUtil.parse(raw);
        String subject = claims.getSubject();
        return new SimpleAuthenticationInfo(subject, raw, getName());
    }
}
