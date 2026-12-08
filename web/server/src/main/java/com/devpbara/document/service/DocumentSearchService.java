package com.devpbara.document.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.repository.DocumentRepository;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DocumentSearchService {

    private static final Pattern WHITESPACE = Pattern.compile("\\s+", Pattern.UNICODE_CHARACTER_CLASS);
    private static final int MAX_HITS = 5;
    private static final int SNIPPET_LENGTH = 240;

    private final DocumentService documentService;
    private final DocumentRepository documentRepository;

    public Coverage coverage(Document document) {
        document.ensureReady();
        return coverage(document.totalPages(), documentRepository.findSearchablePages(document.getId()));
    }

    public SearchResult search(DocId id, String query) {
        if (query == null || query.length() > 150 || WHITESPACE.matcher(query).replaceAll("").isEmpty()) {
            throw BusinessException.invalidInput("검색어는 1~150자로 입력해 주세요.");
        }
        Document document = documentService.get(id);
        document.ensureReady();
        int totalPages = document.totalPages();
        String phrase = WHITESPACE.matcher(query).replaceAll(" ").strip();
        Pattern phrasePattern = literal(phrase);
        List<Pattern> words = Arrays.stream(phrase.split(" ")).distinct().map(DocumentSearchService::literal).toList();
        var pages = documentRepository.findPageSearchTexts(id);
        var candidates = new ArrayList<Candidate>();
        for (var page : pages) {
            String text = WHITESPACE.matcher(page.text()).replaceAll(" ");
            var exactMatch = phrasePattern.matcher(text);
            if (exactMatch.find()) {
                candidates.add(new Candidate(page.pageNumber(), words.size() + 1, snippet(text, exactMatch.start())));
                continue;
            }
            int firstMatch = text.length();
            int score = 0;
            for (Pattern word : words) {
                var match = word.matcher(text);
                if (match.find()) {
                    firstMatch = Math.min(firstMatch, match.start());
                    score++;
                }
            }
            if (score > 0) {
                candidates.add(new Candidate(page.pageNumber(), score, snippet(text, firstMatch)));
            }
        }
        List<Hit> hits = candidates.stream()
                .sorted(Comparator.comparingInt(Candidate::score).reversed().thenComparingInt(Candidate::pageNumber))
                .limit(MAX_HITS)
                .map(candidate -> new Hit(candidate.pageNumber(), candidate.snippet()))
                .toList();
        return new SearchResult(coverage(totalPages, pages.stream().map(page -> page.pageNumber()).sorted().toList()), hits);
    }

    private static Coverage coverage(int totalPages, List<Integer> searchablePages) {
        SearchStatus status = searchablePages.isEmpty() ? SearchStatus.NO_SEARCHABLE_TEXT
                : searchablePages.size() == totalPages ? SearchStatus.SEARCHABLE : SearchStatus.PARTIALLY_SEARCHABLE;
        return new Coverage(status, totalPages, searchablePages);
    }

    private static Pattern literal(String text) {
        return Pattern.compile(text, Pattern.LITERAL | Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    }

    private static String snippet(String text, int matchStart) {
        int from = Math.max(0, matchStart - 50);
        int to = Math.min(text.length(), from + SNIPPET_LENGTH);
        if (from > 0 && Character.isLowSurrogate(text.charAt(from))) {
            from--;
        }
        if (Character.isHighSurrogate(text.charAt(to - 1))) {
            to--;
        }
        return (from > 0 ? "…" : "") + text.substring(from, to).strip() + (to < text.length() ? "…" : "");
    }

    public enum SearchStatus { NO_SEARCHABLE_TEXT, PARTIALLY_SEARCHABLE, SEARCHABLE }

    public record Coverage(SearchStatus status, int totalPages, List<Integer> searchablePages) { }

    public record SearchResult(Coverage coverage, List<Hit> hits) { }

    public record Hit(int pageNumber, String snippet) { }

    private record Candidate(int pageNumber, int score, String snippet) { }
}
