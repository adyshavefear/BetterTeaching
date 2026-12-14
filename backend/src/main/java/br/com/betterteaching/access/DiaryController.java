package br.com.betterteaching.access;

import br.com.betterteaching.academic.DiaryService;
import br.com.betterteaching.academic.DiaryService.*;
import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/turmas/{codigo}")
class DiaryController {
    private final DiaryService diary;

    DiaryController(DiaryService diary) {
        this.diary = diary;
    }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void duplicate() {}

    @PostMapping("/alunos")
    @ResponseStatus(HttpStatus.CREATED)
    void enroll(Principal user,@PathVariable String codigo,@RequestBody Student student) {
        diary.enroll(user,codigo,student);
    }

    @GetMapping("/diario")
    List<Entry> list(Principal user,@PathVariable String codigo,@RequestParam int bimestre,
                     @RequestParam int avaliacao,@RequestParam LocalDate data) {
        return diary.list(user,codigo,bimestre,avaliacao,data);
    }

    @PutMapping("/notas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void grade(Principal user,@PathVariable String codigo,@RequestParam int bimestre,
               @RequestParam int avaliacao,@RequestBody Grade grade) {
        diary.grade(user,codigo,bimestre,avaliacao,grade);
    }

    @PutMapping("/frequencia")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void attendance(Principal user,@PathVariable String codigo,@RequestParam LocalDate data,
                    @RequestBody Attendance entry) {
        diary.attendance(user,codigo,data,entry);
    }

    @PostMapping("/alunos/lote")
    @ResponseStatus(HttpStatus.CREATED)
    void importStudents(Principal user, @PathVariable String codigo, @RequestBody List<Student> alunos) {
        diary.importStudents(user, codigo, alunos);
    }

    @PostMapping("/notas/lote")
    @ResponseStatus(HttpStatus.CREATED)
    void importGrades(Principal user, @PathVariable String codigo, @RequestParam int bimestre,
                      @RequestParam int avaliacao, @RequestBody List<ReviewedGrade> notas) {
        diary.importGrades(user, codigo, bimestre, avaliacao, notas);
    }
}
