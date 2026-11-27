var H5P = window.H5P = window.H5P || {};
H5P.SingleChoiceSet = H5P.SingleChoiceSet || {};
/**
 * SingleChoiceResultSlide - Represents the result slide
 */
H5P.SingleChoiceSet.ResultSlide = (function ($, EventDispatcher) {

  /**
   * @constructor
   * @param {number} maxscore Max score
   */
  function ResultSlide(maxscore) {
    EventDispatcher.call(this);

    this.maxscore = maxscore;
    this.$resultSlide = $('<div>', {
      'class': 'h5p-sc-slide h5p-sc-set-results',
      'css': {left: (maxscore * 150) + '%'}
    });

    this.$buttonContainer = $('<div/>', {
      'class': 'h5p-sc-button-container'
    }).appendTo(this.$resultSlide);

    this.component;
    this.header;
  }

  // inherits from EventDispatchers prototype
  ResultSlide.prototype = Object.create(EventDispatcher.prototype);

  // set the constructor
  ResultSlide.prototype.constructor = ResultSlide;

  /**
   * Focus the header for screen readers, in case there are no buttons
   */
  ResultSlide.prototype.setFocus = function () {
    this.a11yText?.focus();
  };

  /**
   * Show the result slide, with updated results
   *
   * @param {object} params.l10n Translation strings
   * @param {[object]} params.questions The question objects, including answers
   * @param {[object]} params.userResponses What the user has answered
   * @param {number} params.totalScore The total score
   * @param {string} params.slideNumText Accessible text for slide number
   */
  ResultSlide.prototype.showSlide = function (params) {
    if(this.component) {
      this.component.remove();
    }

    const stripHtml = (html) => {
      const decoder = document.createElement('div');
      decoder.innerHTML = html;
      return decoder.textContent || decoder.innerText || '';
    }

    this.component = H5P.Components.ResultScreen({
      header: params.l10n.resultHeader,
      scoreHeader: params.l10n.totalScore.replace(':score', params.totalScore).replace(':maxScore', this.maxscore),
      questionGroups: [{
        listHeaders: [ params.l10n.resultTableHeader, params.l10n.resultScoreTableHeader ],
        questions: params.questions.map((question, i) => {
          const score = question.options.answers[params.userResponses[i]]?.correct ? '1' : '0';
          return {
            title: stripHtml(question.options.question),
            points: score,
            isCorrect: score === '1',
            userAnswer: stripHtml(question.options.answers[params.userResponses[i]].text),
            correctAnswer: stripHtml(question.options.answers.find(a => a.correct).text),
            correctAnswerPrepend: `${params.l10n.correctAnswerIntroduction}: `
          };
        }),
      }]
    });

    this.$resultSlide[0].prepend(this.component);

    this.header = this.component.querySelector('.h5p-theme-results-title');

    this.a11yText = document.createElement('span');
    this.a11yText.classList.add('h5p-sc-a11y');
    this.a11yText.textContent = params.slideNumText;
    this.a11yText.tabIndex = -1;
    this.header.prepend(this.a11yText);
  };

  /**
   * Append the resultslide to a container
   *
   * @param  {jQuery} $container The container
   * @return {jQuery}            This dom element
   */
  ResultSlide.prototype.appendTo = function ($container) {
    this.$resultSlide.appendTo($container);
    return this.$resultSlide;
  };

  return ResultSlide;
})(H5P.jQuery, H5P.EventDispatcher);
