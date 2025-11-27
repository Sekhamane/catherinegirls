import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Book, Video, Brain, CheckCircle2 } from "lucide-react";
import Quiz from "@/components/Quiz";
import { cybersecurityContent } from "@/data/cybersecurityContent";

const topicContent: Record<string, any> = cybersecurityContent;

const Topic = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("learn");
  
  const topic = topicContent[topicId || ""];

  if (!topic) {
    return <div>Topic not found</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Button
          onClick={() => navigate(-1)}
          variant="ghost"
          className="mb-6 gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Topics
        </Button>

        <div className="text-center mb-8 animate-fade-in">
          <div className="text-6xl mb-4">{topic.emoji}</div>
          <h1 className="text-4xl md:text-5xl font-bold mb-2">{topic.title}</h1>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="learn" className="gap-2">
              <Book className="w-4 h-4" />
              Learn
            </TabsTrigger>
            <TabsTrigger value="videos" className="gap-2">
              <Video className="w-4 h-4" />
              Videos
            </TabsTrigger>
            <TabsTrigger value="quiz" className="gap-2">
              <Brain className="w-4 h-4" />
              Quiz
            </TabsTrigger>
          </TabsList>

          <TabsContent value="learn" className="animate-fade-in">
            <Card className="p-6 md:p-8">
              <div className="prose prose-lg max-w-none prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-li:text-foreground">
                {topic.learn.content.split('\n').map((line: string, i: number) => {
                  if (line.startsWith('**') && line.endsWith('**')) {
                    return <h3 key={i} className="text-2xl font-bold mt-6 mb-3">{line.replace(/\*\*/g, '')}</h3>;
                  }
                  if (line.startsWith('✨') || line.startsWith('📏') || line.startsWith('🎭') || line.startsWith('🚫') || line.startsWith('📝') || line.startsWith('🔄') || line.startsWith('👥') || line.startsWith('✌️') || line.includes('**')) {
                    return <p key={i} className="my-2 leading-relaxed">{line}</p>;
                  }
                  if (line.trim().startsWith('-')) {
                    return <li key={i} className="ml-6 my-1">{line.replace('-', '').trim()}</li>;
                  }
                  if (line.trim()) {
                    return <p key={i} className="my-3 leading-relaxed">{line}</p>;
                  }
                  return null;
                })}
              </div>
              
              <div className="mt-8 p-4 bg-success/10 border-l-4 border-success rounded-r-lg">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-1" />
                  <p className="text-sm">
                    Great job learning about {topic.title}! When you're ready, test your knowledge with the quiz.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="videos" className="animate-fade-in">
            <div className="space-y-6">
              {topic.learn.videos.map((video: any, index: number) => (
                <Card key={index} className="overflow-hidden">
                  <div className="p-4 bg-gradient-to-r from-primary/10 to-accent/10">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Video className="w-5 h-5" />
                      {video.title}
                    </h3>
                  </div>
                  <div className="aspect-video">
                    <iframe
                      width="100%"
                      height="100%"
                      src={video.url}
                      title={video.title}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    ></iframe>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="quiz" className="animate-fade-in">
            <Quiz questions={topic.quiz} topicTitle={topic.title} topicId={topicId || ""} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Topic;
