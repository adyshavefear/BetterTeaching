package br.com.betterteaching.academic;

import br.com.betterteaching.access.AccountService;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DiaryService {
    private final JdbcTemplate db;
    private final AccountService accounts;

    DiaryService(JdbcTemplate db, AccountService accounts) {
        this.db = db;
        this.accounts = accounts;
    }

    public record Student(String aluno, int chamada) {}
    public record Grade(int chamada, BigDecimal nota) {}
    public record Attendance(int chamada, String presenca) {}
    public record Entry(int chamada, String aluno, BigDecimal nota, String presenca) {}

    long classroom(Principal user, String code) {
        return classroom(accounts.owner(user), code);
    }

    private long classroom(long owner, String code) {
        return db.query("SELECT ID_TURMA FROM TB_BT_TURMA WHERE ID_USUARIO=? AND CD_ORIGEM=? AND FL_ARQUIVADA='N'",
                (rs,i)->rs.getLong(1), owner, code)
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

    public void enroll(Principal user,String codigo,Student student) {
        long id = classroom(user,codigo);
        validateStudent(student);
        db.update(INSERT_STUDENT, id, student.aluno().strip(), student.chamada());
    }

    private static final String INSERT_STUDENT =
        "INSERT INTO TB_BT_MATRICULA (ID_TURMA,CD_ALUNO,NU_CHAMADA) VALUES (?,?,?)";

    private void validateStudent(Student student) {
        if(student==null || student.chamada()<1 || student.chamada()>9999 || student.aluno()==null
                || student.aluno().isBlank() || student.aluno().length()>128)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    public List<Entry> list(Principal user,String codigo,int bimestre,
                     int avaliacao,LocalDate data) {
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

    @Transactional
    public void grade(Principal user,String codigo,int bimestre,
               int avaliacao,Grade grade) {
        validate(bimestre,avaliacao);
        long id=enrollment(user,codigo,grade.chamada());
        BigDecimal value=grade.nota();
        validateGrade(value);
        lock(id);
        var previous=db.query("SELECT VL_NOTA FROM TB_BT_NOTA WHERE ID_MATRICULA=? AND NU_BIMESTRE=? AND NU_AVALIACAO=?",
            (rs,i)->rs.getBigDecimal(1),id,bimestre,avaliacao);
        if(previous.isEmpty()) insertGrade(id,bimestre,avaliacao,value);
        else {
            if(previous.get(0).compareTo(value)==0) return;
            db.update("UPDATE TB_BT_NOTA SET VL_NOTA=? WHERE ID_MATRICULA=? AND NU_BIMESTRE=? AND NU_AVALIACAO=?",
                value,id,bimestre,avaliacao);
        }
        log(id,field(bimestre,avaliacao),previous.isEmpty()?null:decimal(previous.get(0)),decimal(value));
    }

    private String decimal(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }

    private String field(int term,int exam) {
        return "B"+term+" · Avaliação "+exam;
    }

    private void lock(long id) {
        db.queryForObject("SELECT ID_MATRICULA FROM TB_BT_MATRICULA WHERE ID_MATRICULA=? FOR UPDATE",Long.class,id);
    }

    private void log(long id,String field,String before,String after) {
        db.update("""
            INSERT INTO TB_BT_HISTORICO (ID_MATRICULA,ID_AUTOR,DS_CAMPO,VL_ANTERIOR,VL_NOVO,ID_TURMA)
            SELECT m.ID_MATRICULA,t.ID_USUARIO,?,?,?,m.ID_TURMA FROM TB_BT_MATRICULA m
            JOIN TB_BT_TURMA t ON t.ID_TURMA=m.ID_TURMA WHERE m.ID_MATRICULA=?
            """, ps -> {
                ps.setString(1,field);
                ps.setString(2,before);
                ps.setString(3,after);
                ps.setLong(4,id);
            });
    }

    private void validateGrade(BigDecimal value) {
        if(value==null || value.signum()<0 || value.compareTo(BigDecimal.TEN)>0 || value.stripTrailingZeros().scale()>1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    private static final String INSERT_GRADE =
        "INSERT INTO TB_BT_NOTA (ID_MATRICULA,NU_BIMESTRE,NU_AVALIACAO,VL_NOTA) VALUES (?,?,?,?)";

    private void insertGrade(long id,int bimestre,int avaliacao,BigDecimal value) {
        db.update(INSERT_GRADE,
            id,bimestre,avaliacao,value);
    }

    @Transactional
    public void attendance(Principal user,String codigo,LocalDate data,
                    Attendance entry) {
        long id=enrollment(user,codigo,entry.chamada());
        if(!"P".equals(entry.presenca()) && !"F".equals(entry.presenca()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        java.sql.Date day=java.sql.Date.valueOf(data);
        lock(id);
        var previous=db.query("SELECT FL_PRESENCA FROM TB_BT_FREQUENCIA WHERE ID_MATRICULA=? AND DT_AULA=?",
                (rs,i)->rs.getString(1),id,day);
        if(previous.isEmpty()) db.update("INSERT INTO TB_BT_FREQUENCIA (ID_MATRICULA,DT_AULA,FL_PRESENCA) VALUES (?,?,?)",
            id,day,entry.presenca());
        else {
            if(previous.get(0).equals(entry.presenca())) return;
            db.update("UPDATE TB_BT_FREQUENCIA SET FL_PRESENCA=? WHERE ID_MATRICULA=? AND DT_AULA=?",
                entry.presenca(),id,day);
        }
        log(id,"Frequência · "+data,previous.isEmpty()?null:previous.get(0),entry.presenca());
    }

    public record ReviewedGrade(int chamada, String aluno, BigDecimal nota) {}

    private void checkBatch(List<?> batch) {
        if (batch == null || batch.isEmpty() || batch.size() > 200)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    @Transactional
    public void importStudents(Principal user, String codigo, List<Student> students) {
        long id = classroom(user,codigo);
        checkBatch(students);
        var rows = new ArrayList<Object[]>(students.size());
        for (Student student : students) {
            validateStudent(student);
            rows.add(new Object[]{id, student.aluno().strip(), student.chamada()});
        }
        db.batchUpdate(INSERT_STUDENT, rows);
    }

    @Transactional
    public void importGrades(Principal user, String codigo, int bimestre, int avaliacao, List<ReviewedGrade> grades) {
        long owner = accounts.owner(user);
        long id = classroom(owner, codigo);
        validate(bimestre,avaliacao);
        checkBatch(grades);
        int first = Integer.MAX_VALUE;
        int last = Integer.MIN_VALUE;
        for (ReviewedGrade grade : grades) {
            if (grade == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            validateGrade(grade.nota());
            first = Math.min(first, grade.chamada());
            last = Math.max(last, grade.chamada());
        }

        // UK_BT_CHAMADA limita a leitura à faixa de chamadas da turma autorizada.
        var enrollments = new HashMap<Student, Long>();
        db.query("""
            SELECT NU_CHAMADA, CD_ALUNO, ID_MATRICULA FROM TB_BT_MATRICULA
             WHERE ID_TURMA=? AND NU_CHAMADA BETWEEN ? AND ?
            """, rs -> {
                enrollments.put(new Student(rs.getString(2), rs.getInt(1)), rs.getLong(3));
            }, id, first, last);

        var marks = new ArrayList<Object[]>(grades.size());
        var events = new ArrayList<Object[]>(grades.size());
        String label = field(bimestre, avaliacao);
        for (ReviewedGrade grade : grades) {
            Long enrollment = enrollments.remove(new Student(grade.aluno(), grade.chamada()));
            if (enrollment == null) throw new ResponseStatusException(HttpStatus.CONFLICT);
            marks.add(new Object[]{enrollment, bimestre, avaliacao, grade.nota()});
            events.add(new Object[]{enrollment, owner, label, decimal(grade.nota()), id});
        }
        // Apenas INSERT. Uma colisão na PK desfaz o lote inteiro, inclusive o histórico.
        db.batchUpdate(INSERT_GRADE, marks);
        db.batchUpdate("""
            INSERT INTO TB_BT_HISTORICO (ID_MATRICULA,ID_AUTOR,DS_CAMPO,VL_NOVO,ID_TURMA)
            VALUES (?,?,?,?,?)
            """, events);
    }
}
