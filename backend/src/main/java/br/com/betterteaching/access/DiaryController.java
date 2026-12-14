package br.com.betterteaching.access;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/turmas/{codigo}")
class DiaryController {
    private final JdbcTemplate db;
    private final AccountService accounts;

    DiaryController(JdbcTemplate db, AccountService accounts) {
        this.db = db;
        this.accounts = accounts;
    }

    record Student(String aluno, int chamada) {}
    record Grade(int chamada, BigDecimal nota) {}
    record Attendance(int chamada, String presenca) {}
    record Entry(int chamada, String aluno, BigDecimal nota, String presenca) {}

    private long classroom(Principal user, String code) {
        return db.query("SELECT ID_TURMA FROM TB_BT_TURMA WHERE ID_USUARIO=? AND CD_ORIGEM=? AND FL_ARQUIVADA='N'",
                (rs,i)->rs.getLong(1), accounts.owner(user), code)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private long enrollment(Principal user, String code, int number) {
        return db.query("SELECT ID_MATRICULA FROM TB_BT_MATRICULA WHERE ID_TURMA=? AND NU_CHAMADA=?",
                (rs,i)->rs.getLong(1), classroom(user,code), number)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private void validate(int term,int exam) {
        if (term<1 || term>4 || exam<1 || exam>3) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void duplicate() {}

    @PostMapping("/alunos")
    @ResponseStatus(HttpStatus.CREATED)
    void enroll(Principal user,@PathVariable String codigo,@RequestBody Student student) {
        long id=classroom(user,codigo);
        if(student.chamada()<1 || student.chamada()>9999 || student.aluno()==null
                || student.aluno().isBlank() || student.aluno().length()>128)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO TB_BT_MATRICULA (ID_TURMA,CD_ALUNO,NU_CHAMADA) VALUES (?,?,?)",
            id,student.aluno().strip(),student.chamada());
    }

    @GetMapping("/diario")
    List<Entry> list(Principal user,@PathVariable String codigo,@RequestParam int bimestre,
                     @RequestParam int avaliacao,@RequestParam LocalDate data) {
        validate(bimestre,avaliacao);
        return db.query("""
            SELECT m.NU_CHAMADA,m.CD_ALUNO,n.VL_NOTA,f.FL_PRESENCA
            FROM TB_BT_MATRICULA m
            LEFT JOIN TB_BT_NOTA n ON n.ID_MATRICULA=m.ID_MATRICULA AND n.NU_BIMESTRE=? AND n.NU_AVALIACAO=?
            LEFT JOIN TB_BT_FREQUENCIA f ON f.ID_MATRICULA=m.ID_MATRICULA AND f.DT_AULA=?
            WHERE m.ID_TURMA=? ORDER BY m.NU_CHAMADA
            """,(rs,i)->new Entry(rs.getInt(1),rs.getString(2),rs.getBigDecimal(3),rs.getString(4)),
            bimestre,avaliacao,java.sql.Date.valueOf(data),classroom(user,codigo));
    }

    @PutMapping("/notas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void grade(Principal user,@PathVariable String codigo,@RequestParam int bimestre,
               @RequestParam int avaliacao,@RequestBody Grade grade) {
        validate(bimestre,avaliacao);
        long id=enrollment(user,codigo,grade.chamada());
        BigDecimal value=grade.nota();
        if(value==null || value.signum()<0 || value.compareTo(BigDecimal.TEN)>0 || value.stripTrailingZeros().scale()>1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int rows=db.update("""
            UPDATE TB_BT_NOTA SET VL_NOTA=? WHERE ID_MATRICULA=? AND NU_BIMESTRE=? AND NU_AVALIACAO=?
            """,value,id,bimestre,avaliacao);
        if(rows==0) db.update("INSERT INTO TB_BT_NOTA (ID_MATRICULA,NU_BIMESTRE,NU_AVALIACAO,VL_NOTA) VALUES (?,?,?,?)",
            id,bimestre,avaliacao,value);
    }

    @PutMapping("/frequencia")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void attendance(Principal user,@PathVariable String codigo,@RequestParam LocalDate data,
                    @RequestBody Attendance entry) {
        long id=enrollment(user,codigo,entry.chamada());
        if(!"P".equals(entry.presenca()) && !"F".equals(entry.presenca()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        java.sql.Date day=java.sql.Date.valueOf(data);
        int rows=db.update("UPDATE TB_BT_FREQUENCIA SET FL_PRESENCA=? WHERE ID_MATRICULA=? AND DT_AULA=?",
            entry.presenca(),id,day);
        if(rows==0) db.update("INSERT INTO TB_BT_FREQUENCIA (ID_MATRICULA,DT_AULA,FL_PRESENCA) VALUES (?,?,?)",
            id,day,entry.presenca());
    }
}
