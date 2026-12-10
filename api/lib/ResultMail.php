<?php

declare(strict_types=1);

/**
 * Validates the result payload sent by the app and renders the email (text + HTML).
 */
final class ResultMail
{
    private const MAX_ITEMS = 50;
    private const MAX_TEXT = 600;
    private const MAX_SHORT = 120;
    private const LETTERS = ['A', 'B', 'C', 'D'];

    /** @param array<string,mixed> $data validated payload */
    private function __construct(private readonly array $data)
    {
    }

    /**
     * @param mixed $raw decoded JSON
     * @throws InvalidArgumentException when the payload is malformed
     */
    public static function fromPayload(mixed $raw): self
    {
        if (!is_array($raw)) {
            throw new InvalidArgumentException('Dữ liệu không hợp lệ.');
        }
        $items = $raw['items'] ?? null;
        if (!is_array($items) || $items === [] || count($items) > self::MAX_ITEMS) {
            throw new InvalidArgumentException('Danh sách câu hỏi không hợp lệ.');
        }
        $cleanItems = array_map([self::class, 'cleanItem'], array_values($items));
        $total = count($cleanItems);
        $correct = count(array_filter($cleanItems, static fn (array $i): bool => $i['ok']));

        return new self([
            'student' => self::str($raw['student'] ?? '', self::MAX_SHORT) ?: 'Con',
            'grade' => self::str($raw['grade'] ?? '', self::MAX_SHORT),
            'subject' => self::str($raw['subject'] ?? '', self::MAX_SHORT),
            'semester' => self::str($raw['semester'] ?? '', self::MAX_SHORT),
            'lesson' => self::str($raw['lesson'] ?? '', self::MAX_SHORT * 2),
            'testName' => self::str($raw['testName'] ?? '', self::MAX_SHORT),
            // Score is recomputed from picks/answers; this keeps numbers consistent, it does NOT prove authenticity.
            'correct' => $correct,
            'total' => $total,
            'score10' => round($correct / $total * 10, 1),
            'items' => $cleanItems,
        ]);
    }

    /** @return array{q:string,lesson:string,options:string[],picked:?int,answer:int,ok:bool} */
    private static function cleanItem(mixed $item): array
    {
        if (!is_array($item) || !is_array($item['options'] ?? null) || count($item['options']) !== 4) {
            throw new InvalidArgumentException('Câu hỏi không hợp lệ.');
        }
        $answer = $item['answer'] ?? null;
        $picked = $item['picked'] ?? null;
        if (!is_int($answer) || $answer < 0 || $answer > 3) {
            throw new InvalidArgumentException('Đáp án không hợp lệ.');
        }
        if ($picked !== null && (!is_int($picked) || $picked < 0 || $picked > 3)) {
            throw new InvalidArgumentException('Lựa chọn không hợp lệ.');
        }
        return [
            'q' => self::str($item['q'] ?? '', self::MAX_TEXT),
            'lesson' => self::str($item['lesson'] ?? '', self::MAX_SHORT * 2),
            'options' => array_map(static fn (mixed $o): string => self::str($o, self::MAX_TEXT), array_values($item['options'])),
            'picked' => $picked,
            'answer' => $answer,
            'ok' => $picked === $answer,
        ];
    }

    private static function str(mixed $value, int $max): string
    {
        if (!is_string($value) && !is_int($value) && !is_float($value)) {
            return '';
        }
        // Strip control + invisible format chars (bidi overrides, zero-width...), keep "\n".
        $text = preg_replace('/(?!\n)[\p{Cc}\p{Cf}]/u', '', trim((string) $value)) ?? '';
        return mb_substr($text, 0, $max);
    }

    public function subject(string $prefix): string
    {
        $d = $this->data;
        return trim("{$prefix} {$d['student']} đạt {$d['score10']} điểm – {$d['subject']} {$d['grade']} – {$d['testName']}");
    }

    private function optionLabel(array $item, ?int $index): string
    {
        return $index === null ? '(chưa làm)' : self::LETTERS[$index] . '. ' . $item['options'][$index];
    }

    public function text(): string
    {
        $d = $this->data;
        $lines = [
            "KẾT QUẢ LÀM BÀI CỦA {$d['student']}",
            "Lớp: {$d['grade']} | Môn: {$d['subject']} | {$d['semester']}",
            "Bài: {$d['lesson']} | {$d['testName']}",
            "Điểm: {$d['score10']}/10 (đúng {$d['correct']}/{$d['total']} câu)",
            'Thời gian: ' . date('d/m/Y H:i'),
            str_repeat('-', 40),
        ];
        foreach ($d['items'] as $n => $item) {
            $status = $item['ok'] ? 'ĐÚNG' : ($item['picked'] === null ? 'CHƯA LÀM' : 'SAI');
            $lines[] = sprintf('Câu %d [%s] %s', $n + 1, $status, $item['q']);
            $lines[] = '   Con chọn: ' . $this->optionLabel($item, $item['picked']);
            if (!$item['ok']) {
                $lines[] = '   Đáp án đúng: ' . $this->optionLabel($item, $item['answer']);
            }
        }
        return implode("\n", $lines);
    }

    public function html(): string
    {
        $d = $this->data;
        $e = static fn (string|int|float $v): string => htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $color = $d['score10'] >= 8 ? '#1f9d55' : ($d['score10'] >= 5 ? '#b25e09' : '#d64545');

        $rows = '';
        foreach ($d['items'] as $n => $item) {
            $bg = $item['ok'] ? '#e6f7ee' : '#fdecec';
            $status = $item['ok'] ? '✅ Đúng' : ($item['picked'] === null ? '⚪ Chưa làm' : '❌ Sai');
            $rows .= '<tr style="background:' . $bg . '">'
                . '<td style="padding:8px;border:1px solid #dde4f5;text-align:center">' . ($n + 1) . '</td>'
                . '<td style="padding:8px;border:1px solid #dde4f5">' . nl2br($e($item['q']))
                . ($item['lesson'] !== '' ? '<br><small style="color:#5b6785">' . $e($item['lesson']) . '</small>' : '') . '</td>'
                . '<td style="padding:8px;border:1px solid #dde4f5">' . $e($this->optionLabel($item, $item['picked'])) . '</td>'
                . '<td style="padding:8px;border:1px solid #dde4f5">' . $e($this->optionLabel($item, $item['answer'])) . '</td>'
                . '<td style="padding:8px;border:1px solid #dde4f5;white-space:nowrap">' . $status . '</td>'
                . '</tr>';
        }

        return '<!DOCTYPE html><html lang="vi"><body style="font-family:Arial,sans-serif;color:#1f2a44;margin:0;padding:16px">'
            . '<h2 style="margin:0 0 8px">📚 Kết quả làm bài của ' . $e($d['student']) . '</h2>'
            . '<table style="border-collapse:collapse;margin-bottom:12px">'
            . '<tr><td style="padding:2px 12px 2px 0">Lớp / Môn:</td><td><b>' . $e($d['grade']) . ' – ' . $e($d['subject']) . ' (' . $e($d['semester']) . ')</b></td></tr>'
            . '<tr><td style="padding:2px 12px 2px 0">Bài:</td><td><b>' . $e($d['lesson']) . '</b></td></tr>'
            . '<tr><td style="padding:2px 12px 2px 0">Đề:</td><td><b>' . $e($d['testName']) . '</b></td></tr>'
            . '<tr><td style="padding:2px 12px 2px 0">Thời gian:</td><td>' . $e(date('d/m/Y H:i')) . '</td></tr>'
            . '</table>'
            . '<p style="font-size:22px;margin:8px 0">Điểm: <b style="color:' . $color . '">' . $e($d['score10']) . '/10</b>'
            . ' &nbsp;(đúng ' . $e($d['correct']) . '/' . $e($d['total']) . ' câu)</p>'
            . '<table style="border-collapse:collapse;width:100%;font-size:14px">'
            . '<tr style="background:#4f7cff;color:#fff"><th style="padding:8px">#</th><th style="padding:8px;text-align:left">Câu hỏi</th>'
            . '<th style="padding:8px;text-align:left">Con chọn</th><th style="padding:8px;text-align:left">Đáp án đúng</th><th style="padding:8px">Kết quả</th></tr>'
            . $rows . '</table>'
            . '<p style="color:#5b6785;font-size:12px;margin-top:16px">Email tự động từ ứng dụng Bé Học Giỏi.</p>'
            . '</body></html>';
    }
}
