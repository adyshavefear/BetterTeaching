package br.com.betterteaching.access;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
class PasswordController {
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder;
    private final SecureRandom random=new SecureRandom();

    PasswordController(JdbcTemplate db,BCryptPasswordEncoder encoder) {
        this.db=db;
        this.encoder=encoder;
    }

    record Password(String atual,String nova) {}
    record Reset(String login,String codigo,String nova) {}

    private static String digest(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }

    static boolean valid(String password) {
        return password!=null && !password.isBlank() && password.length()>=12
            && password.getBytes(StandardCharsets.UTF_8).length<=72;
    }

    private String verify(String login,String password) {
        var hash=db.query("SELECT DS_HASH FROM TB_BT_USUARIO WHERE NM_PROVEDOR='local' AND CD_EXTERNO=?",
                (rs,i)->rs.getString(1),login);
        if(hash.isEmpty() || !valid(password) || !encoder.matches(password,hash.get(0)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return hash.get(0);
    }

    @PostMapping("/conta/codigo")
    Map<String,String> generate(Principal user,@RequestBody Password data) {
        String hash=verify(user.getName(),data.atual());
        byte[] bytes=new byte[24];
        random.nextBytes(bytes);
        String code=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        if(db.update("UPDATE TB_BT_USUARIO SET CD_RECUPERACAO=? WHERE NM_PROVEDOR='local' AND CD_EXTERNO=? AND DS_HASH=?",
                digest(code),user.getName(),hash)!=1) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("codigo",code);
    }

    @PostMapping("/conta/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void change(Principal user,@RequestBody Password data) {
        String current=verify(user.getName(),data.atual());
        if(!valid(data.nova()) || data.nova().equals(data.atual())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if(db.update("""
            UPDATE TB_BT_USUARIO SET DS_HASH=?,CD_RECUPERACAO=NULL,NU_SESSAO=NU_SESSAO+1
            WHERE NM_PROVEDOR='local' AND CD_EXTERNO=? AND DS_HASH=?
            """,encoder.encode(data.nova()),user.getName(),current)!=1) throw new ResponseStatusException(HttpStatus.CONFLICT);
    }

    @PostMapping("/recuperar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@RequestBody Reset data) {
        if(!valid(data.nova()) || data.codigo()==null || !data.codigo().matches("[a-zA-Z0-9_-]{32}")
                || data.login()==null || data.login().length()>40) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if(db.update("""
            UPDATE TB_BT_USUARIO SET DS_HASH=?,CD_RECUPERACAO=NULL,NU_SESSAO=NU_SESSAO+1
            WHERE NM_PROVEDOR='local' AND CD_EXTERNO=? AND CD_RECUPERACAO=?
            """,encoder.encode(data.nova()),data.login(),digest(data.codigo()))!=1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }
}
