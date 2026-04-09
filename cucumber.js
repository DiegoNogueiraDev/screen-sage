module.exports = {
  default: {
    requireModule: ['tsx'],
    require: ['step_definitions/**/*.ts'],
    paths: ['features/**/*.feature'],
    format: ['progress', 'html:reports/report.html'],
  },
};
