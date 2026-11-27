var H5P = window.H5P = window.H5P || {};
H5P.SingleChoiceSet = H5P.SingleChoiceSet || {};

H5P.SingleChoiceSet.SingleChoice = (function ($, EventDispatcher, Alternative) {
  /**
   * Constructor function.
   */
  function SingleChoice(options, index, id, isAutoConfinue) {
    EventDispatcher.call(this);
    // Extend defaults with provided options
    this.options = $.extend(true, {}, {
      question: '',
      answers: [],
    }, options);
    this.isAutoConfinue = isAutoConfinue;
    // Keep provided id.
    this.index = index;
    this.id = id;
    this.answered = false;

    for (let i = 0; i < this.options.answers.length; i++) {
      this.options.answers[i] = {
        text: this.options.answers[i],
        correct: i === 0,
        answerIndex: i,
      };
    }
    // Randomize alternatives
    this.options.answers = H5P.shuffleArray(this.options.answers);
  }

  SingleChoice.prototype = Object.create(EventDispatcher.prototype);
  SingleChoice.prototype.constructor = SingleChoice;

  /**
   * appendTo function invoked to append SingleChoice to container
   *
   * @param {jQuery} $container
   * @param {boolean} isCurrent Current slide we are on
   * @param {string} slideNumText Sr readable text for slide position. E.g. "Slide 2 of 3"
   */
  SingleChoice.prototype.appendTo = function ($container, isCurrent, slideNumText) {
    const self = this;
    this.$container = $container;

    // Index of the currently focused option.
    let focusedOption;

    this.$choice = $('<div>', {
      class: `h5p-sc-slide h5p-sc${isCurrent ? ' h5p-sc-current-slide' : ''}`,
      css: { left: `${self.index * 150}%` },
    });

    const questionId = `single-choice-${self.id}-question-${self.index}`;

    const $introduction = $('<div>', {
      class: 'h5p-question-introduction',
    });

    const $question = $('<div>', {
      id: questionId,
      class: 'h5p-sc-question',
      html: this.options.question,
    })

    const a11yText = document.createElement('span');
    a11yText.classList.add('h5p-sc-a11y');
    a11yText.textContent = slideNumText;
    a11yText.tabIndex = -1;

    $question.prepend(a11yText);
    $introduction.append($question);
    this.$choice.append($introduction);

    const $alternatives = $('<ul>', {
      class: 'h5p-sc-alternatives',
      role: 'radiogroup',
      'aria-labelledby': questionId,
    });

    /**
     * List of Alternatives
     *
     * @type {Alternative[]}
     */
    this.alternatives = self.options.answers.map((opts) => new Alternative(opts));

    /**
     * Handles click on an alternative
     */
    const handleAlternativeSelected = function (event) {
      const { $element } = event.data;
      const { correct } = event.data;
      const { answerIndex } = event.data;

      if ($element.parent().hasClass('h5p-sc-selected')) {
        return;
      }

      self.trigger('alternative-selected', {
        correct,
        index: self.index,
        answerIndex,
        currentIndex: $element.index(),
      });

      $element.addClass('h5p-sc-selected').parent().addClass('h5p-sc-selected');

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        $element.addClass('h5p-sc-drummed');
        self.showResult(correct, answerIndex);
      }
      else {
        H5P.Transition.onTransitionEnd($element.find('.h5p-sc-progressbar'), () => {
          $element.addClass('h5p-sc-drummed');
          self.showResult(correct, answerIndex);
        }, 700);
      }

      // indicate that this question is anwered
      this.setAnswered(true);
    };

    /**
     * Handles focusing one of the options, making the rest non-tabbable.
     * @private
     */
    const handleFocus = function (answer, index) {
      // Keep track of currently focused option
      focusedOption = index;

      // remove tabbable all alternatives
      self.alternatives.forEach((alternative) => {
        alternative.notTabbable();
      });
      answer.tabbable();
    };

    /**
     * Handles moving the focus from the current option to the previous option.
     * @private
     */
    const handlePreviousOption = function () {
      if (focusedOption === 0) {
        // wrap around to last
        this.focusOnAlternative(self.alternatives.length - 1);
      }
      else {
        this.focusOnAlternative(focusedOption - 1);
      }
    };

    /**
     * Handles moving the focus from the current option to the next option.
     * @private
     */
    const handleNextOption = function () {
      if ((focusedOption === this.alternatives.length - 1)) {
        // wrap around to first
        this.focusOnAlternative(0);
      }
      else {
        this.focusOnAlternative(focusedOption + 1);
      }
    };

    /**
     * Handles moving the focus to the first option
     * @private
     */
    const handleFirstOption = function () {
      this.focusOnAlternative(0);
    };

    /**
     * Handles moving the focus to the last option
     * @private
     */
    const handleLastOption = function () {
      this.focusOnAlternative(self.alternatives.length - 1);
    };

    for (let i = 0; i < this.alternatives.length; i++) {
      const alternative = this.alternatives[i];

      if (i === 0) {
        alternative.tabbable();
      }

      alternative.appendTo($alternatives);
      alternative.on('focus', handleFocus.bind(this, alternative, i), this);
      alternative.on('alternative-selected', handleAlternativeSelected, this);
      alternative.on('previousOption', handlePreviousOption, this);
      alternative.on('nextOption', handleNextOption, this);
      alternative.on('firstOption', handleFirstOption, this);
      alternative.on('lastOption', handleLastOption, this);
    }

    this.$choice.append($alternatives);
    $container.append(this.$choice);
    return this.$choice;
  };

  /**
   * Focus on an alternative by index
   *
   * @param {Number} index The index of the alternative to focus on
   */
  SingleChoice.prototype.focusOnAlternative = function (index) {
    if (!this.answered || !this.isAutoConfinue) {
      this.alternatives[index].focus();
    }
  };

  /**
   * Sets if the question was answered
   *
   * @param {Boolean} answered If this question was answered
   */
  SingleChoice.prototype.setAnswered = function (answered) {
    this.answered = answered;
  };

  /**
   * Reveals the result for a question
   *
   * @param  {boolean} correct True uf answer was correct, otherwise false
   * @param  {number} answerIndex Original index of answer
   */
  SingleChoice.prototype.showResult = function (correct, answerIndex) {
    const self = this;

    const $correctAlternative = self.$choice.find('.h5p-sc-is-correct');

    H5P.Transition.onTransitionEnd($correctAlternative, () => {
      self.trigger('finished', {
        correct,
        index: self.index,
        answerIndex,
      });
      self.setAriaAttributes();
    }, 600);

    // Reveal corrects and wrong
    self.$choice.find('.h5p-sc-is-wrong').addClass('h5p-sc-reveal-wrong');
    $correctAlternative.addClass('h5p-sc-reveal-correct');
  };

  /**
   * Reset a11y text for selected options
   */
  SingleChoice.prototype.resetA11yText = function () {
    const self = this;
    self.$choice.find('.h5p-sc-alternative .h5p-sc-a11y').text('');
  };

  /**
   * Make a11y text readable for screen reader
   */
  SingleChoice.prototype.setA11yTextReadable = function () {
    const self = this;
    self.$choice.find('.h5p-sc-alternative .h5p-sc-a11y').attr('aria-hidden', false);
  };

  /**
   * Set aria attributes for choice
   */
  SingleChoice.prototype.setAriaAttributes = function () {
    const self = this;
    // A11y mode is enabled
    if (!self.isAutoConfinue) {
      self.$choice.find('.h5p-sc-alternative.h5p-sc-selected').attr('aria-checked', true);
      self.$choice.find('.h5p-sc-alternative').attr('aria-disabled', true);
    }
  };

  /**
   * Reset aria attributes
   */
  SingleChoice.prototype.resetAriaAttributes = function () {
    const self = this;
    // A11y mode is enabled
    if (!self.isAutoConfinue) {
      const alternative = self.$choice.find('.h5p-sc-alternative');
      alternative.removeAttr('aria-disabled');
      alternative.removeAttr('aria-checked');
    }
  };

  return SingleChoice;
}(H5P.jQuery, H5P.EventDispatcher, H5P.SingleChoiceSet.Alternative));
