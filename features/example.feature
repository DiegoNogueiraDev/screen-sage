Feature: Example OCR BDD Test
  As a QA engineer
  I want to verify that text is visible on screen
  So that I can automate visual E2E tests

  @smoke
  Scenario: Detect text on screen
    Given I see the text "Desktop" on screen
    When I click on text "Desktop"
    Then I should see the text "Desktop" on screen

  @smoke
  Scenario: Verify text absence
    Then I should not see the text "NonexistentText12345" on screen

Feature: Exemplo de Teste BDD com OCR
  Como um engenheiro de QA
  Eu quero verificar que textos estao visiveis na tela
  Para automatizar testes E2E visuais

  @smoke
  Scenario: Detectar texto na tela
    Given eu vejo o texto "Desktop" na tela
    When eu clico no texto "Desktop"
    Then eu devo ver o texto "Desktop"
