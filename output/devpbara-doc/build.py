from docx import Document
from docx.shared import Mm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

OUT = 'C:/Users/cyh01/Desktop/pdlink/output/devpbara-doc/뎁피바라_프로젝트_소개서.docx'
doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Mm(210), Mm(297)
sec.top_margin, sec.bottom_margin = Mm(19), Mm(18)
sec.left_margin, sec.right_margin = Mm(21), Mm(21)
for name in ['Normal', 'Title', 'Subtitle', 'Heading 1', 'Heading 2', 'List Bullet']:
    s = doc.styles[name]
    s.font.name = '맑은 고딕'
    s._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), '맑은 고딕')
    s.font.color.rgb = RGBColor(0,0,0)
    s.paragraph_format.space_after = Pt(6)
    s.paragraph_format.line_spacing = 1.16
doc.styles['Normal'].font.size = Pt(10)
doc.styles['Title'].font.size = Pt(25)
doc.styles['Title'].font.bold = True
doc.styles['Subtitle'].font.size = Pt(11)
for name, size in [('Heading 1',13), ('Heading 2',10.5)]:
    s=doc.styles[name]; s.font.size=Pt(size); s.font.bold=True
    s.paragraph_format.space_before=Pt(12 if name=='Heading 1' else 7)
    s.paragraph_format.space_after=Pt(5)
doc.styles['List Bullet'].font.size=Pt(10)
doc.styles['List Bullet'].paragraph_format.space_after=Pt(4)

def p(text, bold_lead=None):
    a=doc.add_paragraph()
    if bold_lead:
        a.add_run(bold_lead).bold=True
    a.add_run(text)
    return a
def h(text): doc.add_heading(text, 1)
def sub(text, body):
    doc.add_heading(text,2); p(body)
def bullet(lead, body):
    a=doc.add_paragraph(style='List Bullet'); a.add_run(lead).bold=True; a.add_run(body)

doc.add_paragraph('뎁피바라 DEV P BARA', 'Title')
doc.add_paragraph('기획서의 요구사항과 실제 구현 코드를 연결하는 도구', 'Subtitle')

h('01  프로젝트 개요')
p('뎁피바라(DEV-P-BARA)는 기획서의 특정 영역에 SPEC 핀을 찍고, 해당 요구사항을 실제 구현 코드와 연결하는 도구입니다. 개발자는 IDE에서 기획서 영역을 바로 열고, 기획자와 리뷰어는 웹에서 요구사항이 어느 파일의 몇 번째 줄에 구현되었는지 확인할 수 있습니다.')

h('02  문제점과 개발 배경')
p('기획서는 PDF나 메신저에, 코드는 Git 저장소에 흩어져 있어 두 자료를 오가며 맥락을 찾는 데 시간이 듭니다. “기획서 2페이지의 이 버튼”처럼 페이지 단위로 공유하면 정확한 영역과 예외 조건을 다시 찾아야 합니다.')
p('반대로 코드만으로는 어떤 요구사항을 구현했는지 파악하기 어렵습니다. 구현 누락을 확인하거나 유지보수할 때 기획서를 다시 살펴보거나 작성자에게 의도를 묻게 됩니다.')

h('03  주요 구현 기능')
sub('웹 기획서 뷰어', 'PDF·PPTX·이미지를 업로드하고 구현할 영역을 드래그하면 SPEC-1과 같은 고유 핀이 발급됩니다. 공유 링크를 열면 해당 페이지로 이동하고 핀 영역이 강조됩니다.')
sub('VS Code와 JetBrains IDE 연동', '코드에 @spec 주석을 붙이거나, 소스 수정 없이 .devpbara 매핑 파일에서 코드 심볼과 핀을 연결합니다. CodeLens 또는 Code Vision에서 핀을 클릭하면 IDE 옆 패널에서 해당 기획서 영역을 바로 볼 수 있습니다.')
sub('GitLab 역추적', 'GitLab Webhook으로 변경을 감지하고 @spec 주석을 분석해 코드 위치를 저장합니다. GitLab을 연결한 프로젝트에서는 웹의 기획서 핀에서 해당 커밋의 파일과 줄로 이동할 수 있습니다.')

h('04  사용 기술 스택')
bullet('웹 프론트엔드  ', 'TypeScript, React, React Router, Vite')
bullet('백엔드 및 데이터베이스  ', 'Java 21, Spring Boot, Spring Security·JWT, MariaDB, Flyway')
bullet('문서 처리  ', 'Apache PDFBox, Apache POI')
bullet('IDE 및 저장소 연동  ', 'VS Code Extension API, IntelliJ Platform SDK·JCEF, GitLab API·Webhook')

doc.add_page_break()
h('05  AI 활용 방식')
p('OpenCode의 AI 코딩 에이전트를 활용했습니다. 웹 뷰어, IDE 확장, GitLab 연동을 작업 단위로 나누고, 각 요청에 사용 흐름, 공통 API·주석 형식, 완료 기준을 함께 제시했습니다.')
p('구현 결과를 검토한 뒤 실제 화면에서 발견한 문제와 재현 조건을 다음 요청에 전달해 수정 범위를 좁혔습니다.')
sub('문제 해결 사례', 'IntelliJ에서 웹 화면은 열리지만 로그인만 실패한 사례에서는 HTTP 버전별 재현 결과와 Windows의 로컬 주소 차이를 전달했습니다. 이를 바탕으로 플러그인의 HTTP 설정과 Vite 바인딩을 수정하고, 웹과 플러그인 빌드로 변경을 확인했습니다.')

h('06  기대 효과와 활용 방안')
sub('개발자 주도 요구사항 체크리스트', '기획자가 먼저 핀을 만들어 줄 필요 없이, 개발자가 기획서를 받자마자 버튼·정책·예외 조건별로 SPEC을 표시할 수 있습니다. 구현할 때마다 코드를 연결하고 기획서와 IDE의 연결 목록을 대조하면 빠뜨린 요구사항을 찾기 쉽습니다.')
sub('코드 리뷰와 유지보수', 'PR/MR에 SPEC 링크를 함께 공유하면 리뷰어가 구현 코드와 기획 의도를 바로 비교할 수 있습니다. 담당자가 바뀐 뒤에도 코드에서 원래 요구사항을 다시 찾을 수 있습니다.')
sub('향후 확장 방향  AI 구현 결과 검토', 'MCP나 에이전트용 API로 AI가 SPEC을 읽고, 구현한 코드에 주석이나 매핑을 남기도록 확장할 수 있습니다. 사람은 요구사항별로 어느 코드가 바뀌었는지, 연결이 빠진 항목은 무엇인지 확인할 수 있습니다. 이 기능은 향후 확장 방향입니다.')

h('07  데모 및 GitHub URL')
bullet('시연 영상  ', '1분 40초 데모 영상')
bullet('GitHub  ', 'yh010217/pdlink')
bullet('배포 URL  ', '')

h('08  첨부 자료')
bullet('시연 가이드북  ', '웹 공유, VS Code·JetBrains 연동 화면 캡처 18장과 시연 대본')
bullet('구조 및 흐름도  ', 'DB 관계, 웹·IDE 동작, GitLab 연동 흐름')
bullet('활용 및 확장 자료  ', '업무 활용 및 AI 에이전트 확장 비전')

doc.core_properties.title = '뎁피바라 프로젝트 소개서'
doc.core_properties.subject = '기획서와 구현 코드를 연결하는 도구'
doc.core_properties.author = ''
doc.save(OUT)
print(OUT)
