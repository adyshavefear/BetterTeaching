package br.com.betterteaching.access;


import java.security.Principal;
import java.time.LocalDate;
import br.com.betterteaching.access.AccountService.Account;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
class AccountController {
    private final AccountService service;
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder;

    AccountController(JdbcTemplate db, BCryptPasswordEncoder encoder, AccountService service) {
        this.service = service;
        this.db = db;
        this.encoder = encoder;
    }

    record Teacher(String login, String senha, LocalDate validade) {}
    record Subscription(LocalDate validade, boolean suspensa, long versao) {}
    record Classroom(String nome, int ano, String codigo) {}

    @GetMapping("/csrf")
    Map<String,String> csrf(CsrfToken token) { return Map.of("token",token.getToken()); }

    @GetMapping("/conta")
    Account current(Principal principal) { return service.current(principal); }

    @GetMapping("/admin/professores")
    List<Account> teachers() { return service.accounts("u.FL_PERFIL='PROFESSOR'"); }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void duplicate() {}

    @PostMapping("/admin/professores")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    void create(@RequestBody Teacher teacher) {
        if (teacher.login()==null || !teacher.login().matches("[a-z0-9._-]{3,40}") || teacher.login().equals("admin")
                || !PasswordController.valid(teacher.senha()) || teacher.validade()==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO TB_BT_USUARIO (NM_PROVEDOR,CD_EXTERNO,DS_HASH) VALUES ('local',?,?)",
                teacher.login(),encoder.encode(teacher.senha()));
        db.update("""
            INSERT INTO TB_BT_ASSINATURA (ID_USUARIO,DT_VALIDADE)
            SELECT ID_USUARIO,? FROM TB_BT_USUARIO WHERE NM_PROVEDOR='local' AND CD_EXTERNO=?
            """, java.sql.Date.valueOf(teacher.validade()),teacher.login());
    }

    @PutMapping("/admin/professores/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void update(@PathVariable long id,@RequestBody Subscription subscription) {
        if (subscription.validade()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int changed = db.update("""
            UPDATE TB_BT_ASSINATURA SET DT_VALIDADE=?,FL_SUSPENSA=?,NU_VERSAO=NU_VERSAO+1
            WHERE ID_USUARIO=? AND NU_VERSAO=?
            """,java.sql.Date.valueOf(subscription.validade()),subscription.suspensa()?"S":"N",id,subscription.versao());
        if (changed!=1) throw new ResponseStatusException(HttpStatus.CONFLICT);
        if (subscription.suspensa()) {
            db.update("UPDATE TB_BT_USUARIO SET NU_SESSAO=NU_SESSAO+1 WHERE ID_USUARIO=?", id);
        }
    }

    record Renewal(String referencia,long versao) {}

    @PostMapping("/admin/professores/{id}/renovar")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void renew(Principal principal,@PathVariable long id,@RequestBody Renewal data) {
        if(data.referencia()==null || !data.referencia().matches("[a-zA-Z0-9_-]{6,64}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        LocalDate today=LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo"));
        LocalDate end=db.query("SELECT DT_VALIDADE FROM TB_BT_ASSINATURA WHERE ID_USUARIO=? AND NU_VERSAO=? FOR UPDATE",
                (rs,i)->rs.getDate(1)==null?today:rs.getDate(1).toLocalDate(),id,data.versao())
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT));
        LocalDate next=(end.isBefore(today)?today:end).plusMonths(1);
        db.update("INSERT INTO TB_BT_RENOVACAO (ID_USUARIO,ID_ADMIN,CD_REFERENCIA,DT_VALIDADE) VALUES (?,?,?,?)",
                id,service.current(principal).id(),data.referencia(),java.sql.Date.valueOf(next));
        update(id,new Subscription(next,false,data.versao()));
    }

    record Summary(String nome, int ano, String codigo, long matriculas, long lancadas, java.math.BigDecimal media) {}

    @GetMapping("/turmas")
    List<Summary> classes(Principal principal, @RequestParam(defaultValue="1") int bimestre,
                          @RequestParam(defaultValue="1") int avaliacao) {
        long owner = service.owner(principal);
        if (bimestre < 1 || bimestre > 4 || avaliacao < 1 || avaliacao > 3)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return db.query("""
            SELECT t.NM_TURMA, t.NU_ANO, t.CD_ORIGEM, COUNT(m.ID_MATRICULA),
                   COUNT(n.VL_NOTA), ROUND(AVG(n.VL_NOTA), 2)
            FROM TB_BT_TURMA t
            LEFT JOIN TB_BT_MATRICULA m ON m.ID_TURMA = t.ID_TURMA
            LEFT JOIN TB_BT_NOTA n ON n.ID_MATRICULA = m.ID_MATRICULA
                AND n.NU_BIMESTRE = ? AND n.NU_AVALIACAO = ?
            WHERE t.ID_USUARIO = ? AND t.FL_ARQUIVADA = 'N'
            GROUP BY t.NM_TURMA, t.NU_ANO, t.CD_ORIGEM
            ORDER BY t.NU_ANO DESC, t.NM_TURMA
            """, (rs,i) -> new Summary(rs.getString(1),rs.getInt(2),rs.getString(3),
                rs.getLong(4),rs.getLong(5),rs.getBigDecimal(6)), bimestre, avaliacao, owner);
    }

    @PostMapping("/turmas")
    @ResponseStatus(HttpStatus.CREATED)
    void add(Principal principal,@RequestBody Classroom turma) {
        long id=service.owner(principal);
        if (turma.nome()==null || turma.nome().isBlank() || turma.nome().length()>60 || turma.ano()<1900 || turma.ano()>9999)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO TB_BT_TURMA (ID_USUARIO,CD_ORIGEM,NM_TURMA,NU_ANO) VALUES (?,?,?,?)",
            id,UUID.randomUUID().toString(),turma.nome().strip(),turma.ano());
    }
}
